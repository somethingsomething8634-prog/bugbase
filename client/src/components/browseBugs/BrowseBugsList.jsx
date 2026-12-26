import { Link } from "react-router-dom";
import { LuBugOff } from "react-icons/lu";
import BrowseBugCard from "./BrowseBugsCard";

function BrowseBugsList({
    bugs,
    loading,
    projectId,
    handleClearAll,
    getLinkedDuplicateCount,
    currentPage,
    totalPages,
    totalBugs,
    onPageChange
}) {
    const getPageNumbers = () => {
        const pages = [];
        const start = Math.max(1, currentPage - 2);
        const end = Math.min(totalPages, currentPage + 2);

        for (let page = start; page <= end; page++) {
            pages.push(page);
        }

        return pages;
    };

    const paginationButtonClass =
        "inline-flex min-h-9 items-center justify-center rounded-md border border-[#303030] bg-[#101010] px-3.5 text-sm font-medium text-[#A3A3A3] transition-colors hover:border-[#454545] hover:bg-[#171717] hover:text-[#F5F5F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#737373] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B] disabled:cursor-not-allowed disabled:opacity-40";

    return (
        <section className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-base font-semibold tracking-tight text-[#F5F5F5]">
                        Bug Reports
                    </h2>

                    <p className="mt-1 text-sm text-[#737373]">
                        Explore bugs reported in this project.
                    </p>
                </div>

                <span className="inline-flex min-h-8 shrink-0 items-center rounded-md border border-[#303030] bg-[#101010] px-3 text-xs font-medium tabular-nums text-[#A3A3A3]">
                    {totalBugs} {totalBugs === 1 ? "Bug" : "Bugs"}
                </span>
            </div>

            {loading ? (
                <div
                    className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-lg border border-[#262626] bg-[#0B0B0B] p-8"
                    role="status"
                    aria-live="polite"
                >
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#303030] border-t-[#D4D4D4]" />

                    <p className="text-sm text-[#737373]">
                        Loading bugs...
                    </p>
                </div>
            ) : bugs.length === 0 ? (
                <div className="flex min-h-[260px] flex-col items-center justify-center rounded-lg border border-[#262626] bg-[#0B0B0B] px-5 py-12 text-center sm:px-8">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-[#262626] bg-[#101010]">
                        <LuBugOff className="h-5 w-5 text-[#858585]" />
                    </div>

                    <h3 className="text-base font-semibold text-[#F5F5F5]">
                        No Bugs Found
                    </h3>

                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#737373]">
                        No bugs match your current search or filters. Try adjusting your filters or clear them to see all reported bugs.
                    </p>

                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                        <button
                            type="button"
                            onClick={handleClearAll}
                            className="inline-flex min-h-9 items-center justify-center rounded-md border border-[#303030] bg-[#101010] px-4 py-2 text-sm font-medium text-[#C4C4C4] transition-colors hover:border-[#454545] hover:bg-[#171717] hover:text-[#F5F5F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#737373] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]"
                        >
                            Clear All
                        </button>

                        <Link
                            to={`/projects/${projectId}/bugs/new`}
                            className="inline-flex min-h-9 items-center justify-center rounded-md border border-[#E5E5E5] bg-[#E5E5E5] px-4 py-2 text-sm font-semibold text-[#0B0B0B] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]"
                        >
                            + Report New Bug
                        </Link>
                    </div>
                </div>
            ) : (
                <>
                    <div className="grid min-w-0 gap-3">
                        {bugs.map((bug) => (
                            <BrowseBugCard
                                key={bug._id}
                                bug={bug}
                                getLinkedDuplicateCount={getLinkedDuplicateCount}
                            />
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <nav
                            className="flex flex-wrap items-center justify-center gap-2 border-t border-[#262626] pt-4"
                            aria-label="Bug list pagination"
                        >
                            <button
                                type="button"
                                onClick={() => onPageChange(currentPage - 1)}
                                disabled={currentPage === 1 || loading}
                                className={paginationButtonClass}
                            >
                                Previous
                            </button>

                            {getPageNumbers().map((page) => (
                                <button
                                    key={page}
                                    type="button"
                                    onClick={() => onPageChange(page)}
                                    disabled={loading}
                                    aria-current={currentPage === page ? "page" : undefined}
                                    aria-label={`Go to page ${page}`}
                                    className={`inline-flex min-h-9 min-w-9 items-center justify-center rounded-md border px-3 text-sm font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#737373] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B] disabled:cursor-not-allowed disabled:opacity-40 ${currentPage === page
                                            ? "border-[#454545] bg-[#222222] text-[#F5F5F5]"
                                            : "border-[#303030] bg-[#101010] text-[#A3A3A3] hover:border-[#454545] hover:bg-[#171717] hover:text-[#F5F5F5]"
                                        }`}
                                >
                                    {page}
                                </button>
                            ))}

                            <button
                                type="button"
                                onClick={() => onPageChange(currentPage + 1)}
                                disabled={currentPage === totalPages || loading}
                                className={paginationButtonClass}
                            >
                                Next
                            </button>
                        </nav>
                    )}

                    {totalBugs > 0 && (
                        <p className="text-center text-xs tabular-nums text-[#737373]">
                            Showing {(currentPage - 1) * 10 + 1}–{Math.min(currentPage * 10, totalBugs)} of {totalBugs} bugs
                        </p>
                    )}
                </>
            )}
        </section>
    );
}

export default BrowseBugsList;