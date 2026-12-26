import { useState } from "react";

function ProjectCreateForm({
    name,
    setName,
    description,
    setDescription,
    creating,
    onSubmit
}) {
    const [nameError, setNameError] = useState("");

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!name.trim()) {
            setNameError("Project name is required.");
            return;
        }

        setNameError("");
        onSubmit(e);
    };

    return (
        <section className="w-full min-w-0 overflow-hidden rounded-lg border border-[#262626] bg-[#0B0B0B]">
            <div className="px-4 py-4">
                <h2 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                    Create New Project
                </h2>

                <p className="mt-1 text-xs text-[#737373]">
                    Start a new workspace for your team.
                </p>
            </div>

            <div className="p-4">
                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="space-y-5"
                >
                    <div>
                        <label
                            htmlFor="projectName"
                            className="mb-2 block text-xs font-medium text-[#D4D4D4]"
                        >
                            Project Name
                        </label>

                        <input
                            id="projectName"
                            type="text"
                            maxLength={100}
                            spellCheck={false}
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value);

                                if (nameError) {
                                    setNameError("");
                                }
                            }}
                            placeholder="Enter project name"
                            aria-invalid={!!nameError}
                            aria-describedby={
                                nameError ? "projectNameError" : undefined
                            }
                            className={`w-full min-w-0 rounded-md border bg-[#101010] px-3 py-2.5 text-sm text-[#E5E5E5] outline-none transition-colors placeholder:text-[#666666] hover:border-[#404040] focus:border-[#555555] focus:ring-1 focus:ring-[#404040] ${nameError
                                    ? "border-[#555555]"
                                    : "border-[#262626]"
                                }`}
                        />

                        {nameError && (
                            <p
                                id="projectNameError"
                                role="alert"
                                className="mt-2 text-xs text-[#A3A3A3]"
                            >
                                {nameError}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="projectDescription"
                            className="mb-2 block text-xs font-medium text-[#D4D4D4]"
                        >
                            Description{" "}
                            <span className="font-normal text-[#737373]">
                                (Optional)
                            </span>
                        </label>

                        <textarea
                            id="projectDescription"
                            spellCheck={false}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Add a brief description"
                            rows={4}
                            maxLength={500}
                            className="custom-scrollbar w-full min-w-0 resize-y rounded-md border border-[#262626] bg-[#101010] px-3 py-2.5 text-sm leading-relaxed text-[#E5E5E5] outline-none transition-colors placeholder:text-[#666666] hover:border-[#404040] focus:border-[#555555] focus:ring-1 focus:ring-[#404040]"
                        />

                        <p className="mt-2 text-right text-xs text-[#666666]">
                            {description.length}/500
                        </p>
                    </div>

                    <button
                        type="submit"
                        disabled={creating}
                        className="w-full rounded-md bg-[#E5E5E5] px-4 py-2.5 text-sm font-semibold text-[#111111] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#737373] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        {creating ? "Creating Project..." : "Create Project"}
                    </button>
                </form>
            </div>
        </section>
    );
}

export default ProjectCreateForm;