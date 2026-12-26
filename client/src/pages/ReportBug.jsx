import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { LuBug } from "react-icons/lu";
import api from "../api/axios";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";

import BugBasicInformation from "../components/reportBug/BugBasicInformation";
import BugClassification from "../components/reportBug/BugClassification";
import DuplicateSuggestions from "../components/reportBug/DuplicateSuggestions";
import BugAttachments from "../components/reportBug/BugAttachments";
import BugDebuggingDetails from "../components/reportBug/BugDebuggingDetails";

function ReportBug() {
    const { projectId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    const currentUserId = user?._id || user?.id;

    const [project, setProject] = useState(null);
    const [loading, setLoading] = useState(true);
    const [pageError, setPageError] = useState("");

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [priority, setPriority] = useState("medium");
    const [severity, setSeverity] = useState("medium");
    const [status, setStatus] = useState("open");
    const [dueDate, setDueDate] = useState("");
    const [selectedAssignees, setSelectedAssignees] = useState([]);

    const [reproductionSteps, setReproductionSteps] = useState("");
    const [expectedBehavior, setExpectedBehavior] = useState("");
    const [actualBehavior, setActualBehavior] = useState("");
    const [environment, setEnvironment] = useState("");
    const [errorLogs, setErrorLogs] = useState("");

    const [selectedImages, setSelectedImages] = useState([]);
    const [attachmentError, setAttachmentError] = useState("");

    const [similarBugs, setSimilarBugs] = useState([]);
    const [showDuplicateWarning, setShowDuplicateWarning] = useState(false);
    const [selectedDuplicateId, setSelectedDuplicateId] = useState(null);
    const [selectedCardKey, setSelectedCardKey] = useState(null);

    const [creating, setCreating] = useState(false);
    const [duplicateSelectionError, setDuplicateSelectionError] = useState("");

    const previewUrlsRef = useRef(new Set());

    const fieldClass =
        "w-full min-w-0 rounded-md border border-[#303030] bg-[#101010] px-3.5 py-2.5 text-sm text-[#E5E5E5] placeholder:text-[#525252] outline-none transition-colors focus:border-[#555555] focus:ring-1 focus:ring-[#404040] disabled:cursor-not-allowed disabled:opacity-50";

    const labelClass =
        "mb-2 block text-sm font-medium text-[#D4D4D4]";

    useEffect(() => {
        return () => {
            previewUrlsRef.current.forEach((url) => {
                URL.revokeObjectURL(url);
            });

            previewUrlsRef.current.clear();
        };
    }, []);

    useEffect(() => {
        let isCurrentRequest = true;

        const fetchProject = async () => {
            try {
                setLoading(true);
                setPageError("");

                const response = await api.get(`/projects/${projectId}`);

                if (!isCurrentRequest) return;

                setProject(response.data.project || response.data);
            } catch (err) {
                if (!isCurrentRequest) return;

                console.error("Fetch project error:", err);

                if (err.response?.status === 401) {
                    navigate("/login", { replace: true });
                    return;
                }

                setPageError(
                    err.response?.data?.message ||
                    "Failed to load project details."
                );
            } finally {
                if (isCurrentRequest) {
                    setLoading(false);
                }
            }
        };

        if (projectId) {
            fetchProject();
        } else {
            setPageError("Project ID is missing.");
            setLoading(false);
        }

        return () => {
            isCurrentRequest = false;
        };
    }, [projectId, navigate]);

    useEffect(() => {
        const trimmedTitle = title.trim();
        const trimmedDescription = description.trim();

        if (!trimmedTitle && !trimmedDescription) {
            setSimilarBugs([]);
            setShowDuplicateWarning(false);
            setSelectedCardKey(null);
            setSelectedDuplicateId(null);
            return;
        }

        let isCurrentRequest = true;

        const timer = setTimeout(async () => {
            try {
                const response = await api.post("/bugs/check-duplicate", {
                    title: trimmedTitle,
                    description: trimmedDescription,
                    projectId
                });

                if (!isCurrentRequest) return;

                const matches = Array.isArray(response.data?.similarBugs)
                    ? response.data.similarBugs
                    : [];

                setSimilarBugs(matches);
                setShowDuplicateWarning(matches.length > 0);
            } catch (err) {
                if (!isCurrentRequest) return;

                console.error("Failed to check duplicate bugs:", err);
                setSimilarBugs([]);
                setShowDuplicateWarning(false);
            }
        }, 600);

        return () => {
            isCurrentRequest = false;
            clearTimeout(timer);
        };
    }, [title, description, projectId]);

    const handleImageSelection = (e) => {
        const files = Array.from(e.target.files || []);
        const validImages = [];
        const errors = [];

        files.forEach((file) => {
            if (!file.type.startsWith("image/")) {
                errors.push(`${file.name}: Only image files are allowed.`);
                return;
            }

            if (file.size > 5 * 1024 * 1024) {
                errors.push(`${file.name}: Image must be 5 MB or smaller.`);
                return;
            }

            const preview = URL.createObjectURL(file);
            previewUrlsRef.current.add(preview);

            validImages.push({
                file,
                preview,
                id: `${file.name}-${file.size}-${file.lastModified}`
            });
        });

        if (validImages.length > 0) {
            setSelectedImages((prev) => [...prev, ...validImages]);
        }

        setAttachmentError(errors.join(" "));
        e.target.value = "";
    };

    const handleRemoveImage = (imageId) => {
        setSelectedImages((prev) => {
            const imageToRemove = prev.find((item) => item.id === imageId);

            if (imageToRemove) {
                URL.revokeObjectURL(imageToRemove.preview);
                previewUrlsRef.current.delete(imageToRemove.preview);
            }

            return prev.filter((item) => item.id !== imageId);
        });
    };

    const handleAssigneeToggle = (userId) => {
        setSelectedAssignees((prev) =>
            prev.includes(userId)
                ? prev.filter((id) => id !== userId)
                : [...prev, userId]
        );
    };

    const getBugId = (value) => {
        if (!value) return null;

        if (typeof value === "object") {
            return value._id ? String(value._id) : null;
        }

        return String(value);
    };

    const getBugMaster = (bug) => {
        if (!bug) return null;

        if (!bug.isDuplicate && !bug.duplicateOf) {
            return bug;
        }

        const masterId = getBugId(bug.duplicateOf);

        if (!masterId) return null;

        const populatedMaster =
            typeof bug.duplicateOf === "object"
                ? bug.duplicateOf
                : null;

        if (populatedMaster?._id) {
            return populatedMaster;
        }

        const masterMatch = similarBugs.find((item) => {
            const suggestedBug = item.bug || item;
            return String(suggestedBug._id) === masterId;
        });

        return masterMatch ? masterMatch.bug || masterMatch : null;
    };

    const handleSelectDuplicateBug = (item, uniqueKey) => {
        if (!item) return;

        const bug = item.bug || item;

        const isChildDuplicate = Boolean(
            bug.isDuplicate || bug.duplicateOf
        );

        let masterBug = bug;

        if (isChildDuplicate) {
            masterBug = getBugMaster(bug);
        }

        if (!masterBug?._id) {
            setDuplicateSelectionError(
                "This suggested duplicate has no valid original master bug. Please select another suggestion."
            );
            return;
        }

        if (selectedCardKey === uniqueKey) {
            setSelectedCardKey(null);
            setSelectedDuplicateId(null);
            setDuplicateSelectionError("");
            return;
        }

        setDuplicateSelectionError("");
        setSelectedCardKey(uniqueKey);
        setSelectedDuplicateId(String(masterBug._id));
    };

    const handleCreateBug = async (e) => {
        e.preventDefault();

        if (!title.trim()) return;

        try {
            setCreating(true);

            const bugData = {
                title: title.trim(),
                description: description.trim(),
                priority,
                severity,
                status,
                project: projectId,
                isDuplicate: Boolean(selectedDuplicateId),
                assignees: selectedAssignees.filter(
                    (id) => id && String(id).trim()
                ),
                reproductionSteps: reproductionSteps.trim(),
                expectedBehavior: expectedBehavior.trim(),
                actualBehavior: actualBehavior.trim(),
                environment: environment.trim(),
                errorLogs: errorLogs.trim()
            };

            if (selectedDuplicateId) {
                bugData.duplicateOf = selectedDuplicateId;
            }

            if (dueDate) {
                bugData.dueDate = dueDate;
            }

            const createResponse = await api.post("/bugs", bugData);

            const createdBugId = createResponse.data?._id;

            if (!createdBugId) {
                throw new Error(
                    "Bug was created, but its ID could not be retrieved."
                );
            }

            const failedUploads = [];

            for (const image of selectedImages) {
                try {
                    const formData = new FormData();
                    formData.append("attachment", image.file);

                    await api.post(
                        `/bugs/${createdBugId}/attachments`,
                        formData
                    );
                } catch (uploadError) {
                    console.error(
                        `Failed to upload ${image.file.name}:`,
                        uploadError
                    );

                    failedUploads.push(image.file.name);
                }
            }

            if (failedUploads.length > 0) {
                toast.warning(
                    `Bug created, but ${failedUploads.length} image(s) could not be uploaded. You can try uploading them from Bug Details.`
                );

                navigate(`/projects/${projectId}/bugs`, {
                    replace: true
                });

                return;
            }

            toast.success(
                selectedImages.length > 0
                    ? "Bug created and images uploaded successfully."
                    : "Bug reported successfully."
            );

            navigate(`/projects/${projectId}/bugs`, {
                replace: true
            });
        } catch (err) {
            console.error("Create bug error:", err);

            toast.error(
                err.response?.data?.message ||
                err.message ||
                "Failed to create bug."
            );
        } finally {
            setCreating(false);
        }
    };

    if (loading) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#0B0B0B] text-[#E5E5E5]">
                <div className="flex flex-col items-center gap-3">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#333333] border-t-white" />

                    <p className="text-sm text-[#8A8A8A]">
                        Loading project...
                    </p>
                </div>
            </main>
        );
    }

    if (!project) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#0B0B0B] px-4 py-12 text-[#E5E5E5]">
                <div className="w-full max-w-xl rounded-lg border border-[#262626] bg-[#101010] p-6 text-center sm:p-8">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-[#303030] bg-[#151515] text-[#D4D4D4]">
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="22"
                            height="22"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <circle cx="12" cy="12" r="10" />
                            <path d="M12 8v4" />
                            <path d="M12 16h.01" />
                        </svg>
                    </div>

                    <h2 className="mt-4 text-lg font-semibold text-[#F5F5F5]">
                        Unable to open bug report
                    </h2>

                    <p className="mt-2 text-sm leading-relaxed text-[#D4D4D4]">
                        {pageError || "Project not found."}
                    </p>

                    <Link
                        to="/projects"
                        className="mt-6 inline-flex rounded-md bg-white px-4 py-2.5 text-sm font-medium text-black transition hover:bg-[#E5E5E5]"
                    >
                        Back to Projects
                    </Link>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen min-w-0 overflow-x-hidden bg-[#0B0B0B] text-[#F5F5F5]">
            <section className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8 xl:px-10">
                <div>
                    <div className="flex min-w-0 flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
                        <div className="min-w-0">
                            <p className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                                Report Bug
                            </p>

                            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#F5F5F5] sm:text-3xl">
                                {project.name || "Project"}
                            </h1>

                            <p className="mt-2 text-sm leading-relaxed text-[#8A8A8A]">
                                Add the details needed to investigate and resolve this bug.
                            </p>
                        </div>

                        <Link
                            to={`/projects/${projectId}/bugs`}
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md border border-[#303030] bg-[#101010] px-4 py-2 text-sm font-medium text-[#D4D4D4] transition-colors hover:border-[#454545] hover:bg-[#171717]"
                        >
                            <LuBug size={16} />
                            Back to Bugs
                        </Link>
                    </div>

                    <div className="mt-6 border-b border-[#262626]" />
                </div>

                <section className="min-w-0 rounded-lg border border-[#262626] bg-[#0B0B0B] p-5 sm:p-7 lg:p-8">
                    <form
                        onSubmit={handleCreateBug}
                        spellCheck={false}
                        className="space-y-8"
                    >
                        <div>
                            <BugBasicInformation
                                title={title}
                                setTitle={setTitle}
                                description={description}
                                setDescription={setDescription}
                                fieldClass={fieldClass}
                                labelClass={labelClass}
                            >
                                <DuplicateSuggestions
                                    showDuplicateWarning={showDuplicateWarning}
                                    similarBugs={similarBugs}
                                    selectedCardKey={selectedCardKey}
                                    getBugMaster={getBugMaster}
                                    handleSelectDuplicateBug={handleSelectDuplicateBug}
                                />

                                {duplicateSelectionError && (
                                    <p className="mt-2 text-xs leading-relaxed text-red-400">
                                        {duplicateSelectionError}
                                    </p>
                                )}
                            </BugBasicInformation>
                        </div>

                        <div>
                            <BugClassification
                                priority={priority}
                                setPriority={setPriority}
                                severity={severity}
                                setSeverity={setSeverity}
                                status={status}
                                setStatus={setStatus}
                                fieldClass={fieldClass}
                                labelClass={labelClass}
                            />
                        </div>

                        <div>
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <h2 className="text-base font-semibold tracking-tight text-[#F5F5F5]">
                                        Assign Developers
                                    </h2>

                                    <span className="rounded-md border border-[#303030] bg-[#151515] px-2.5 py-1 text-xs font-medium tabular-nums text-[#A3A3A3]">
                                        {selectedAssignees.length} selected
                                    </span>
                                </div>

                                <p className="text-sm leading-relaxed text-[#8A8A8A]">
                                    Select team members responsible for this bug.
                                </p>
                            </div>

                            <div className="custom-scrollbar mt-4 max-h-60 space-y-1 overflow-y-auto rounded-lg border border-[#262626] bg-[#090909] p-1.5">
                                {project.members?.length > 0 ? (
                                    project.members.map((member) => {
                                        const isSelected =
                                            selectedAssignees.includes(member._id);

                                        const isCurrentUser =
                                            currentUserId &&
                                            String(member._id) ===
                                            String(currentUserId);

                                        return (
                                            <label
                                                key={member._id}
                                                className={`flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 transition-colors ${
                                                    isSelected
                                                        ? "bg-[#191919]"
                                                        : "hover:bg-[#141414]"
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={isSelected}
                                                    onChange={() =>
                                                        handleAssigneeToggle(member._id)
                                                    }
                                                    className="h-4 w-4 shrink-0 cursor-pointer rounded accent-white"
                                                />

                                                <span className="min-w-0 flex-1 break-all text-sm text-[#D4D4D4]">
                                                    {member.name || member.email}

                                                    {isCurrentUser && (
                                                        <span className="ml-1.5 text-xs text-[#737373]">
                                                            (You)
                                                        </span>
                                                    )}
                                                </span>

                                                {isSelected && (
                                                    <span className="shrink-0 text-[11px] font-medium text-[#A3A3A3]">
                                                        Selected
                                                    </span>
                                                )}
                                            </label>
                                        );
                                    })
                                ) : (
                                    <div className="px-3 py-6 text-center">
                                        <p className="text-sm text-[#737373]">
                                            No project members available.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div>
                            <div className="max-w-md">
                                <label className={labelClass}>
                                    Due Date
                                </label>

                                <input
                                    type="date"
                                    value={dueDate}
                                    onChange={(e) => setDueDate(e.target.value)}
                                    className={`${fieldClass} [color-scheme:dark]`}
                                />
                            </div>
                        </div>

                        <div>
                            <BugAttachments
                                selectedImages={selectedImages}
                                attachmentError={attachmentError}
                                creating={creating}
                                handleImageSelection={handleImageSelection}
                                handleRemoveImage={handleRemoveImage}
                            />
                        </div>

                        <div>
                            <BugDebuggingDetails
                                reproductionSteps={reproductionSteps}
                                setReproductionSteps={setReproductionSteps}
                                expectedBehavior={expectedBehavior}
                                setExpectedBehavior={setExpectedBehavior}
                                actualBehavior={actualBehavior}
                                setActualBehavior={setActualBehavior}
                                environment={environment}
                                setEnvironment={setEnvironment}
                                errorLogs={errorLogs}
                                setErrorLogs={setErrorLogs}
                                fieldClass={fieldClass}
                                labelClass={labelClass}
                            />
                        </div>

                        <div className="flex flex-col-reverse justify-end gap-2.5 pt-1 sm:flex-row">
                            <Link
                                to={`/projects/${projectId}/bugs`}
                                className="inline-flex items-center justify-center rounded-md border border-[#303030] bg-[#151515] px-5 py-2.5 text-sm font-medium text-[#D4D4D4] transition-colors hover:border-[#454545] hover:bg-[#202020]"
                            >
                                Cancel
                            </Link>

                            <button
                                type="submit"
                                disabled={creating || !title.trim()}
                                className="inline-flex items-center justify-center gap-2 rounded-md bg-white px-6 py-2.5 text-sm font-medium text-black transition-colors hover:bg-[#E5E5E5] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {creating && (
                                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/20 border-t-black" />
                                )}

                                {creating
                                    ? selectedImages.length > 0
                                        ? "Creating Bug & Uploading Images..."
                                        : "Submitting..."
                                    : "Submit Bug"}
                            </button>
                        </div>
                    </form>
                </section>
            </section>
        </main>
    );
}

export default ReportBug;