import { useState } from "react";

function ProjectManagement({
    name,
    setName,
    description,
    setDescription,
    canManageProject,
    isOwner,
    updating,
    deleting,
    onUpdate,
    onDelete,
}) {
    const [nameError, setNameError] = useState("");

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!name.trim()) {
            setNameError("Project name is required.");
            return;
        }

        setNameError("");
        onUpdate(e);
    };

    return (
        <section className="min-w-0 rounded-lg border border-[#262626] bg-[#0B0B0B] p-4 sm:p-5">
            <div className="mb-5">
                <h2 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                    Project Management
                </h2>

                <p className="mt-1 text-xs leading-relaxed text-[#858585]">
                    Manage your project information and settings.
                </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#B0B0B0]">
                        Project Name
                    </label>

                    <input
                        type="text"
                        maxLength={100}
                        spellCheck={false}
                        disabled={!canManageProject}
                        value={name}
                        onChange={(e) => {
                            setName(e.target.value);
                            if (nameError) setNameError("");
                        }}
                        aria-invalid={!!nameError}
                        aria-describedby={
                            nameError ? "project-name-error" : undefined
                        }
                        className={`w-full rounded-md border bg-[#101010] px-3 py-2.5 text-sm text-[#F5F5F5] outline-none transition-colors placeholder:text-[#666666] hover:border-[#404040] focus:border-[#666666] focus:ring-1 focus:ring-[#404040] disabled:cursor-not-allowed disabled:opacity-60 ${nameError
                                ? "border-[#555555]"
                                : "border-[#262626]"
                            }`}
                    />

                    {nameError && (
                        <p
                            id="project-name-error"
                            className="mt-1.5 text-xs text-[#A3A3A3]"
                        >
                            {nameError}
                        </p>
                    )}
                </div>

                <div>
                    <div className="mb-1.5 flex items-center justify-between">
                        <label className="block text-xs font-medium text-[#B0B0B0]">
                            Description
                        </label>

                        <span className="text-[11px] tabular-nums text-[#666666]">
                            {description.length}/500
                        </span>
                    </div>

                    <textarea
                        rows={4}
                        maxLength={500}
                        spellCheck={false}
                        disabled={!canManageProject}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="custom-scrollbar w-full resize-y rounded-md border border-[#262626] bg-[#101010] px-3 py-2.5 text-sm leading-relaxed text-[#F5F5F5] outline-none transition-colors placeholder:text-[#666666] hover:border-[#404040] focus:border-[#666666] focus:ring-1 focus:ring-[#404040] disabled:cursor-not-allowed disabled:opacity-60"
                    />
                </div>

                {(canManageProject || isOwner) && (
                    <div className="flex justify-end gap-2 pt-1">
                        {isOwner && (
                            <button
                                type="button"
                                onClick={onDelete}
                                disabled={deleting}
                                className="h-9 w-[110px] rounded-md border border-[#383838] bg-[#101010] text-center text-xs font-medium text-[#B0B0B0] transition-colors hover:border-[#555555] hover:bg-[#1A1A1A] hover:text-[#F5F5F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#555555] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {deleting ? "Deleting..." : "Delete Project"}
                            </button>
                        )}

                        {canManageProject && (
                            <button
                                type="submit"
                                disabled={updating}
                                className="h-9 w-[110px] rounded-md bg-[#E5E5E5] text-center text-xs font-semibold text-[#111111] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#737373] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {updating ? "Saving..." : "Save Changes"}
                            </button>
                        )}
                    </div>
                )}
            </form>
        </section>
    );
}

export default ProjectManagement;