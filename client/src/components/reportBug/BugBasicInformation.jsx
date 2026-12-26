const BugBasicInformation = ({
    title,
    setTitle,
    description,
    setDescription,
    fieldClass,
    labelClass,
    children,
}) => {
    return (
        <div className="space-y-5">
            <div className="space-y-1">
                <h2 className="text-base font-semibold tracking-tight text-[#F5F5F5]">
                    Basic Information
                </h2>

                <p className="text-sm leading-relaxed text-[#8A8A8A]">
                    Provide a clear title and description of the issue.
                </p>
            </div>

            <div>
                <label className={labelClass}>
                    Bug Title
                </label>

                <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter a clear and concise bug title"
                    maxLength={150}
                    required
                    className={`${fieldClass} transition-all duration-200`}
                />

                <div className="mt-2 flex justify-end">
                    <span
                        className={`text-xs tabular-nums ${title.length >= 140
                                ? "text-[#A3A3A3]"
                                : "text-[#525252]"
                            }`}
                    >
                        {title.length}/150
                    </span>
                </div>
            </div>

            {children}

            <div>
                <label className={labelClass}>
                    Description{" "}
                    <span className="font-normal text-[#777777]">
                        (Optional)
                    </span>
                </label>

                <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the problem and share any relevant context"
                    rows={5}
                    className={`${fieldClass} custom-scrollbar min-h-[140px] resize-y leading-6`}
                />
            </div>
        </div>
    );
};

export default BugBasicInformation;