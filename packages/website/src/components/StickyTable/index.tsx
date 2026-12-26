import { useEffect, useRef, type ReactNode } from "react";
import { classNames } from "../../ui/classNames";
import { ScrollerCurtains } from "../ScrollerCurtains";
import { Table } from "../Table";
import styles from "./index.module.css";

interface StickyTableProps {
  // The head's rows
  head: ReactNode;
  // The body's tbodies
  children: ReactNode;
  // Lays out the columns at --table-row-header-width and --table-column-width,
  // which the className must set, instead of measuring them to fit their content
  fixedColumnWidths?: boolean;
  // Goes on the root, to set the widths and variables like --table-sticky-tuck
  className?: string;
}

// A table whose head sticks to the page while it scrolls sideways. Sticky
// content can't stick past a scroller, so the head is a table of its own,
// sharing the body's horizontal scroll and its first row's widths. Fixed widths line up
// in the static HTML; measured ones only once the page has loaded
export function StickyTable({
  head,
  children,
  fixedColumnWidths = false,
  className,
}: StickyTableProps) {
  const headScroller = useRef<HTMLDivElement>(null);
  const bodyScroller = useRef<HTMLDivElement>(null);
  const headTable = useRef<HTMLTableElement>(null);
  const bodyTable = useRef<HTMLTableElement>(null);

  useEffect(() => {
    if (fixedColumnWidths) return;

    const headElement = headTable.current!;
    const bodyElement = bodyTable.current!;

    // Cells pinned last time, which may have left the first rows since
    let pinned: HTMLTableCellElement[] = [];

    // Each column takes the wider of its head and body, measured with the
    // widths from last time cleared. The first rows are looked up every time:
    // rows can be removed or reordered, and a detached cell measures 0
    function measure() {
      for (const cell of pinned) cell.style.width = "";

      const headCells = headElement.rows[0].cells;
      const bodyCells = bodyElement.rows[0].cells;
      const widths = Array.from(
        headCells,
        (cell, index) =>
          `${Math.max(
            cell.getBoundingClientRect().width,
            bodyCells[index].getBoundingClientRect().width,
          )}px`,
      );

      pinned = [...headCells, ...bodyCells];

      for (let index = 0; index < widths.length; index++) {
        headCells[index].style.width = widths[index];
        bodyCells[index].style.width = widths[index];
      }
    }

    // A column changing width resizes its table; rows coming and going may not
    const resizeObserver = new ResizeObserver(measure);
    const mutationObserver = new MutationObserver(measure);

    resizeObserver.observe(headElement);
    resizeObserver.observe(bodyElement);
    mutationObserver.observe(bodyElement, { childList: true, subtree: true });

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [fixedColumnWidths]);

  useEffect(() => {
    const headElement = headScroller.current!;
    const bodyElement = bodyScroller.current!;

    // Following fires a scroll on the follower; echoing it back would drag the
    // scroller in use to a stale position
    let echo: HTMLElement | null = null;

    function follow(source: HTMLElement, target: HTMLElement) {
      return () => {
        if (echo === source) {
          echo = null;

          return;
        }

        if (target.scrollLeft === source.scrollLeft) return;

        echo = target;
        target.scrollLeft = source.scrollLeft;
      };
    }

    const followHead = follow(headElement, bodyElement);
    const followBody = follow(bodyElement, headElement);

    headElement.addEventListener("scroll", followHead, { passive: true });
    bodyElement.addEventListener("scroll", followBody, { passive: true });

    return () => {
      headElement.removeEventListener("scroll", followHead);
      bodyElement.removeEventListener("scroll", followBody);
    };
  }, []);

  return (
    <div
      className={classNames(styles["sticky-table"], className)}
      data-fixed-column-widths={fixedColumnWidths}
    >
      <div className={styles.head}>
        <div ref={headScroller} className={styles.scroller}>
          <ScrollerCurtains startCurtain={false} translateWheel={false} />

          <Table.Root ref={headTable} className={styles["head-table"]}>
            <Table.Head>{head}</Table.Head>
          </Table.Root>
        </div>
      </div>

      <div ref={bodyScroller} className={styles.scroller}>
        <ScrollerCurtains startCurtain={false} translateWheel={false} />

        <Table.Root ref={bodyTable} className={styles["body-table"]}>
          {children}
        </Table.Root>
      </div>
    </div>
  );
}
