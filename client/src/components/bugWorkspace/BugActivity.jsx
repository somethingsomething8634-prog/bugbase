import { LuMessageSquare, LuClock } from "react-icons/lu";

function BugActivity({
    mode = "both",
    activityLog = [],
    comments = [],
    currentUser,
    commentMessage,
    postingComment,
    deletingCommentId,
    canAddComment,
    canDeleteComment,
    onCommentChange,
    onAddComment,
    onDeleteComment,
}) {
    const getUserName = (user) => {
        if (!user) return "Unknown user";
        if (typeof user === "string") return user;

        return (
            user.name ||
            user.username ||
            user.email ||
            "Unknown user"
        );
    };

    const formatDate = (date) => {
        if (!date) return "";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "";
        }

        return parsedDate.toLocaleString();
    };

    const getCommentAuthor = (comment) =>
        comment.author || comment.user;

    const getUserId = (user) => {
        if (!user) return null;

        if (typeof user === "string") {
            return user;
        }

        return user._id || user.id || null;
    };

    const canDeleteThisComment = (comment) => {
        if (typeof canDeleteComment === "function") {
            return canDeleteComment(comment);
        }

        return Boolean(canDeleteComment);
    };

    const capitalizeWords = (value) =>
        value.replace(/\b[a-z]/g, (char) => char.toUpperCase());

    const diagnosticFields = {
        "reproduction steps": "Reproduction Steps",
        "expected behavior": "Expected Behavior",
        "actual behavior": "Actual Behavior",
        environment: "Environment",
        "error logs": "Error Logs",
        "investigation notes": "Investigation Notes",
        "resolution notes": "Resolution Notes",
    };

    const renderActivityAction = (action, relatedBugTitle) => {
        if (typeof action !== "string" || !action.trim()) {
            return <>updated the bug</>;
        }

        const diagnosticMatch = action.match(
            /^(updated|removed|cleared) (?:the )?(reproduction steps|expected behavior|actual behavior|environment|error logs|investigation notes|resolution notes)$/i
        );

        if (diagnosticMatch) {
            const verb = diagnosticMatch[1].toLowerCase();

            const field =
                diagnosticFields[
                diagnosticMatch[2].toLowerCase()
                ];

            if (verb === "removed" || verb === "cleared") {
                return <>cleared {field}</>;
            }

            return <>updated {field}</>;
        }

        if (/^(changed|updated) (the )?title$/i.test(action)) {
            return <>changed the Title</>;
        }

        if (/^(cleared|removed) (the )?title$/i.test(action)) {
            return <>cleared the Title</>;
        }

        if (/^(changed|updated) (the )?description$/i.test(action)) {
            return <>changed the Description</>;
        }

        if (/^(cleared|removed) (the )?description$/i.test(action)) {
            return <>cleared the Description</>;
        }

        const valueChangeMatch = action.match(
            /^changed (?:the )?(status|priority|severity) from (.+) to (.+)$/i
        );

        if (valueChangeMatch) {
            const field = capitalizeWords(
                valueChangeMatch[1].toLowerCase()
            );

            return (
                <>
                    changed {field} from {valueChangeMatch[2]} to{" "}
                    {valueChangeMatch[3]}
                </>
            );
        }

        const dueDateSetMatch = action.match(
            /^(?:set|added) (?:the )?due date to (.+)$/i
        );

        if (dueDateSetMatch) {
            return <>set the Due Date to {dueDateSetMatch[1]}</>;
        }

        const dueDateChangeMatch = action.match(
            /^changed (?:the )?due date from (.+) to (.+)$/i
        );

        if (dueDateChangeMatch) {
            return (
                <>
                    changed the Due Date from{" "}
                    {dueDateChangeMatch[1]} to{" "}
                    {dueDateChangeMatch[2]}
                </>
            );
        }

        if (/^(removed|cleared) (the )?due date$/i.test(action)) {
            return <>removed the Due Date</>;
        }

        const mixedAssignmentMatch = action.match(
            /^(?:updated assignees?: )?added (.+?) and removed (.+)$/i
        );

        if (mixedAssignmentMatch) {
            return (
                <>
                    assigned {mixedAssignmentMatch[1]} and unassigned{" "}
                    {mixedAssignmentMatch[2]}
                </>
            );
        }

        if (/^(added|uploaded) an? attachment$/i.test(action)) {
            return <>added attachment</>;
        }

        if (/^(removed|deleted) an? attachment$/i.test(action)) {
            return <>removed attachment</>;
        }

        const assignmentMatch = action.match(
            /^(assigned|unassigned|added|removed) (.+)$/i
        );

        if (assignmentMatch) {
            const verb = assignmentMatch[1].toLowerCase();

            const displayVerb =
                verb === "assigned" || verb === "added"
                    ? "assigned"
                    : "unassigned";

            return (
                <>
                    {displayVerb} {assignmentMatch[2]}
                </>
            );
        }

        if (/^marked this bug as a duplicate of$/i.test(action)) {
            return relatedBugTitle ? (
                <>marked this bug as a duplicate of</>
            ) : (
                <>marked this bug as a duplicate</>
            );
        }

        if (/^removed the duplicate link with$/i.test(action)) {
            return relatedBugTitle ? (
                <>removed the duplicate link with</>
            ) : (
                <>removed a duplicate link</>
            );
        }

        if (/^unlinked$/i.test(action)) {
            return relatedBugTitle ? (
                <>unlinked</>
            ) : (
                <>unlinked a duplicate</>
            );
        }

        if (/^linked$/i.test(action)) {
            return relatedBugTitle ? (
                <>linked</>
            ) : (
                <>linked a duplicate</>
            );
        }

        if (/^linked .+ as a duplicate of this bug$/i.test(action)) {
            return <>linked</>;
        }

        if (/^started investigating this bug$/i.test(action)) {
            return <>started investigating this bug</>;
        }

        if (/^stopped investigating this bug$/i.test(action)) {
            return <>stopped investigating this bug</>;
        }

        return <>{action}</>;
    };

    const sortedActivity = [...activityLog].reverse();

    const activitySection = (
        <section className="flex h-[440px] min-h-0 min-w-0 flex-col rounded-lg border border-[#262626] bg-[#0B0B0B] p-4 sm:p-5">
            <div className="mb-4 shrink-0">
                <div className="flex items-center gap-2">
                    <LuClock
                        size={16}
                        strokeWidth={1.8}
                        className="text-[#858585]"
                    />

                    <h2 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                        Activity Timeline
                    </h2>
                </div>

                <p className="mt-1 text-xs text-[#858585]">
                    Track changes and actions on this bug.
                </p>
            </div>

            {sortedActivity.length > 0 ? (
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain pr-2 custom-scrollbar">
                    {sortedActivity.map((activity, index) => {
                        const relatedBug =
                            activity.relatedBug &&
                                typeof activity.relatedBug === "object"
                                ? activity.relatedBug
                                : null;

                        const relatedBugTitle =
                            relatedBug?.title ||
                            activity.relatedBugTitle ||
                            "";

                        const attachmentName =
                            activity.attachmentName;

                        const action =
                            typeof activity.action === "string"
                                ? activity.action
                                : "";

                        const isDuplicateAction =
                            /duplicate|unlinked|linked/i.test(action);

                        const isAttachmentAction =
                            /attachment/i.test(action);

                        const userName = getUserName(activity.user);

                        const linkedTitleMatch = action.match(
                            /^linked (.+) as a duplicate of this bug$/i
                        );

                        const titleFromAction =
                            linkedTitleMatch?.[1]?.trim() || "";

                        const displayRelatedBugTitle =
                            titleFromAction || relatedBugTitle;

                        const actionContainsTitle =
                            Boolean(titleFromAction);

                        const showRelatedBugTitle =
                            Boolean(displayRelatedBugTitle) &&
                            isDuplicateAction &&
                            !actionContainsTitle;

                        const isUnlinkedAction =
                            /^unlinked$/i.test(action);

                        const isLinkedAction =
                            /^linked$/i.test(action);

                        const isMarkedDuplicateAction =
                            /^marked this bug as a duplicate of$/i.test(
                                action
                            );

                        const isRemovedDuplicateAction =
                            /^removed the duplicate link with$/i.test(
                                action
                            );

                        const formattedAction = renderActivityAction(
                            action,
                            displayRelatedBugTitle
                        );

                        return (
                            <div
                                key={activity._id || index}
                                className="flex gap-3"
                            >
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#262626] bg-[#141414] text-xs font-semibold text-[#D4D4D4]">
                                    {userName.charAt(0).toUpperCase()}
                                </div>

                                <div className="min-w-0 flex-1">
                                    <p className="break-words text-xs leading-5 text-[#D4D4D4]">
                                        <span className="font-semibold text-[#F5F5F5]">
                                            {userName}
                                        </span>{" "}

                                        {formattedAction}

                                        {actionContainsTitle && (
                                            <>
                                                {" "}
                                                "{displayRelatedBugTitle}" as a duplicate of this bug
                                            </>
                                        )}

                                        {showRelatedBugTitle && (
                                            <>
                                                {" "}
                                                {isUnlinkedAction ? (
                                                    <>
                                                        "{displayRelatedBugTitle}" from this bug
                                                    </>
                                                ) : isLinkedAction ? (
                                                    <>
                                                        "{displayRelatedBugTitle}" as a duplicate of this bug
                                                    </>
                                                ) : isMarkedDuplicateAction ? (
                                                    <>
                                                        "{displayRelatedBugTitle}"
                                                    </>
                                                ) : isRemovedDuplicateAction ? (
                                                    <>
                                                        "{displayRelatedBugTitle}"
                                                    </>
                                                ) : (
                                                    <>
                                                        "{displayRelatedBugTitle}"
                                                    </>
                                                )}
                                            </>
                                        )}

                                        {isAttachmentAction &&
                                            attachmentName && (
                                                <>
                                                    {" "}
                                                    "{attachmentName}"
                                                </>
                                            )}

                                        .
                                    </p>

                                    {activity.timestamp && (
                                        <p className="mt-1 text-[11px] text-[#737373]">
                                            {formatDate(activity.timestamp)}
                                        </p>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="flex flex-1 items-center justify-center rounded-md border border-dashed border-[#262626] bg-[#101010] px-3 py-5 text-center text-xs text-[#737373]">
                    No activity recorded yet.
                </div>
            )}
        </section>
    );

    const discussionSection = (
        <section className="flex h-[440px] min-h-0 min-w-0 flex-col rounded-lg border border-[#262626] bg-[#0B0B0B] p-4 sm:p-5">
            <div className="mb-4 shrink-0">
                <h2 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                    Discussion
                </h2>

                <p className="mt-1 text-xs text-[#858585]">
                    Share updates and discuss this bug with your team.
                </p>
            </div>

            {canAddComment && (
                <form
                    onSubmit={onAddComment}
                    className="mb-4 shrink-0"
                >
                    <label className="mb-2 block text-xs font-medium text-[#B0B0B0]">
                        Add a comment
                    </label>

                    <textarea
                        value={commentMessage}
                        onChange={(e) =>
                            onCommentChange(e.target.value)
                        }
                        rows={3}
                        placeholder="Share an update or ask a question..."
                        className="w-full resize-y rounded-md border border-[#262626] bg-[#101010] px-3 py-2.5 text-xs leading-relaxed text-[#E5E5E5] outline-none transition-colors placeholder:text-[#666666] focus:border-[#525252] focus:bg-[#121212]"
                    />

                    <div className="mt-2 flex justify-end">
                        <button
                            type="submit"
                            disabled={
                                postingComment ||
                                !commentMessage?.trim()
                            }
                            className="rounded-md bg-[#E5E5E5] px-3.5 py-2 text-xs font-semibold text-[#111111] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {postingComment
                                ? "Posting..."
                                : "Post Comment"}
                        </button>
                    </div>
                </form>
            )}

            <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain pr-2 custom-scrollbar">
                {comments.map((comment) => {
                    const author = getCommentAuthor(comment);
                    const canDelete = canDeleteThisComment(comment);

                    const isDeleting =
                        deletingCommentId === comment._id;

                    const authorId = getUserId(author);
                    const currentUserId = getUserId(currentUser);

                    const isCurrentUser =
                        Boolean(authorId) &&
                        Boolean(currentUserId) &&
                        String(authorId) === String(currentUserId);

                    return (
                        <div
                            key={comment._id}
                            className="rounded-md border border-[#262626] bg-[#101010] p-3 transition-colors hover:border-[#383838]"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-xs font-semibold text-[#E5E5E5]">
                                        {getUserName(author)}

                                        {isCurrentUser && (
                                            <span className="ml-2 text-[10px] font-medium text-[#737373]">
                                                (You)
                                            </span>
                                        )}
                                    </p>

                                    <p className="mt-1.5 whitespace-pre-wrap break-words text-xs leading-5 text-[#B0B0B0]">
                                        {comment.message ||
                                            comment.text}
                                    </p>

                                    {comment.createdAt && (
                                        <p className="mt-2 text-[11px] text-[#737373]">
                                            {formatDate(comment.createdAt)}
                                        </p>
                                    )}
                                </div>

                                {canDelete && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            onDeleteComment(comment)
                                        }
                                        disabled={isDeleting}
                                        className="shrink-0 rounded-md px-2 py-1 text-[11px] font-medium text-[#737373] transition-colors hover:bg-[#1A1A1A] hover:text-[#E5E5E5] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {isDeleting
                                            ? "Deleting..."
                                            : "Delete"}
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}

                {comments.length === 0 && (
                    <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                        <LuMessageSquare
                            size={26}
                            strokeWidth={1.5}
                            className="mb-3 text-[#525252]"
                        />

                        <p className="text-xs font-medium text-[#A3A3A3]">
                            No comments yet
                        </p>

                        <p className="mt-1 text-xs text-[#737373]">
                            Start the discussion.
                        </p>
                    </div>
                )}
            </div>
        </section>
    );

    if (mode === "activity") {
        return activitySection;
    }

    if (mode === "discussion") {
        return discussionSection;
    }

    return (
        <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-2">
            {activitySection}
            {discussionSection}
        </div>
    );
}

export default BugActivity;