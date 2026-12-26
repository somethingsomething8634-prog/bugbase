import { useEffect, useState } from "react";
import {
    FiTrash2,
    FiFile,
    FiImage,
} from "react-icons/fi";
import {
    LuUpload,
    LuX,
    LuImagePlus,
} from "react-icons/lu";

function BugAttachments({
    attachments = [],
    inputRef,
    canEdit,
    canDeleteAttachment,
    uploading,
    deletingAttachmentId,
    onUpload,
    onDelete,
}) {
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState("");

    const formatFileSize = (bytes) => {
        if (!bytes || bytes <= 0) return "0 KB";

        if (bytes < 1024 * 1024) {
            return `${(bytes / 1024).toFixed(1)} KB`;
        }

        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    useEffect(() => {
        if (!selectedFile) {
            setPreviewUrl("");
            return;
        }

        const objectUrl = URL.createObjectURL(selectedFile);
        setPreviewUrl(objectUrl);

        return () => {
            URL.revokeObjectURL(objectUrl);
        };
    }, [selectedFile]);

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        setSelectedFile(file || null);
    };

    const handleSubmit = async (e) => {
        await onUpload(e);

        if (inputRef.current?.value === "") {
            setSelectedFile(null);
        }
    };

    const handleRemoveSelection = (e) => {
        e.preventDefault();
        e.stopPropagation();

        setSelectedFile(null);

        if (inputRef.current) {
            inputRef.current.value = "";
        }
    };

    return (
        <section className="min-w-0 rounded-lg border border-[#262626] bg-[#0B0B0B] p-4 sm:p-5">
            <div className="mb-5 space-y-1">
                <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                        Attachments
                    </h2>

                    <span className="ml-auto shrink-0 rounded-md border border-[#262626] bg-[#101010] px-2.5 py-1 text-[11px] font-medium text-[#A3A3A3]">
                        {attachments.length} files
                    </span>
                </div>

                <p className="text-xs leading-relaxed text-[#858585]">
                    Add screenshots or images to help developers understand
                    the bug.
                </p>
            </div>

            {canEdit && (
                <form onSubmit={handleSubmit}>
                    <label
                        className={`group flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#383838] bg-[#101010] px-4 py-7 text-center transition-colors duration-200 hover:border-[#505050] hover:bg-[#141414] ${uploading
                                ? "cursor-not-allowed opacity-60"
                                : ""
                            }`}
                    >
                        {selectedFile && previewUrl ? (
                            <div className="flex w-full items-center gap-3 text-left">
                                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md border border-[#262626] bg-[#0B0B0B]">
                                    <img
                                        src={previewUrl}
                                        alt="Selected attachment preview"
                                        className="h-full w-full object-cover"
                                    />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-medium text-[#E5E5E5]">
                                        {selectedFile.name}
                                    </p>

                                    <p className="mt-1 text-[11px] text-[#737373]">
                                        {formatFileSize(selectedFile.size)}
                                    </p>

                                    <p className="mt-1.5 text-[11px] text-[#A3A3A3]">
                                        Click to select another image
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleRemoveSelection}
                                    disabled={uploading}
                                    aria-label="Remove selected image"
                                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#383838] bg-[#090909] text-[#D4D4D4] transition-colors hover:border-[#505050] hover:bg-[#202020] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <LuX size={15} />
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#303030] bg-[#191919] text-[#D4D4D4] transition-colors duration-200 group-hover:border-[#454545]">
                                    <LuImagePlus size={19} />
                                </div>

                                <div className="mt-3 flex flex-wrap items-center justify-center gap-1 text-sm">
                                    <span className="font-medium text-[#E5E5E5]">
                                        Drop an image here or
                                    </span>

                                    <span className="font-semibold text-white underline underline-offset-2">
                                        browse files
                                    </span>
                                </div>

                                <span className="mt-2 text-xs text-[#737373]">
                                    Supported formats: PNG, JPG, WEBP · Up to 5 MB
                                </span>
                            </>
                        )}

                        <input
                            ref={inputRef}
                            type="file"
                            accept="image/*"
                            disabled={uploading}
                            onChange={handleFileChange}
                            className="hidden"
                        />
                    </label>

                    {selectedFile && (
                        <div className="mt-3 flex justify-end">
                            <button
                                type="submit"
                                disabled={uploading}
                                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#E5E5E5] px-3.5 py-2 text-xs font-semibold text-[#111111] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <LuUpload className="h-3.5 w-3.5" />

                                {uploading
                                    ? "Uploading..."
                                    : "Upload Attachment"}
                            </button>
                        </div>
                    )}
                </form>
            )}

            {attachments.length > 0 ? (
                <div className={`${canEdit ? "mt-5" : ""} space-y-3`}>
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-[#D4D4D4]">
                            Uploaded Attachments
                        </p>

                        <span className="text-xs tabular-nums text-[#737373]">
                            {attachments.length} files
                        </span>
                    </div>

                    <div className="max-h-[320px] overflow-y-auto overflow-x-hidden px-1 pt-1 pb-1 custom-scrollbar">
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                            {attachments.map((attachment) => {
                                const imageUrl =
                                    attachment.url ||
                                    attachment.secureUrl ||
                                    attachment.path;

                                const mimeType =
                                    attachment.mimetype ||
                                    attachment.mimeType ||
                                    attachment.type ||
                                    "";

                                const attachmentName =
                                    attachment.originalName ||
                                    attachment.filename ||
                                    attachment.name ||
                                    "Attachment";

                                const isImage =
                                    mimeType.startsWith("image/") ||
                                    /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(
                                        attachmentName
                                    );

                                const attachmentId = attachment._id;

                                const isDeleting =
                                    deletingAttachmentId === attachmentId;

                                return (
                                    <div
                                        key={attachmentId}
                                        className="group flex min-w-0 items-center gap-2.5 rounded-md border border-[#262626] bg-[#101010] p-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#454545] hover:bg-[#141414] hover:shadow-[0_4px_12px_rgba(0,0,0,0.25)]"
                                    >
                                        {isImage && imageUrl ? (
                                            <a
                                                href={imageUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                title="View image"
                                                className="group/image relative h-10 w-10 shrink-0 overflow-hidden rounded-md border border-[#262626] bg-[#171717]"
                                            >
                                                <img
                                                    src={imageUrl}
                                                    alt={attachmentName}
                                                    className="h-full w-full object-cover transition-transform duration-200 group-hover/image:scale-105"
                                                />
                                            </a>
                                        ) : (
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#262626] bg-[#171717]">
                                                <FiFile className="h-4 w-4 text-[#858585]" />
                                            </div>
                                        )}

                                        <div className="min-w-0 flex-1">
                                            {imageUrl ? (
                                                <a
                                                    href={imageUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    title={attachmentName}
                                                    className="block truncate text-xs font-medium text-[#E5E5E5] transition-colors hover:text-white hover:underline"
                                                >
                                                    {attachmentName}
                                                </a>
                                            ) : (
                                                <p
                                                    title={attachmentName}
                                                    className="truncate text-xs font-medium text-[#E5E5E5]"
                                                >
                                                    {attachmentName}
                                                </p>
                                            )}

                                            <p className="mt-1 text-[11px] text-[#737373]">
                                                {isImage ? "Image file" : "Attachment"}
                                            </p>
                                        </div>

                                        {canDeleteAttachment(attachment) && (
                                            <button
                                                type="button"
                                                onClick={() => onDelete(attachment)}
                                                disabled={isDeleting}
                                                title="Delete attachment"
                                                aria-label="Delete attachment"
                                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#737373] transition-colors hover:bg-[#202020] hover:text-[#E5E5E5] disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                {isDeleting ? (
                                                    <span className="text-xs">...</span>
                                                ) : (
                                                    <FiTrash2 className="h-3.5 w-3.5" />
                                                )}
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            ) : (
                <div className={`${canEdit ? "mt-5" : ""} flex flex-col items-center justify-center px-5 py-7 text-center`}>
                    <div className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-md bg-[#171717]">
                        <FiImage className="h-4 w-4 text-[#737373]" />
                    </div>

                    <p className="text-xs font-medium text-[#A3A3A3]">
                        No attachments yet
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-[#737373]">
                        Upload screenshots to help understand this bug.
                    </p>
                </div>
            )}
        </section>
    );
}

export default BugAttachments;