import { useRef, useState, useEffect } from 'react';
import { jsx } from 'react/jsx-runtime';

function ResponsiveDatagridTwo({
  breakpoints,
  dataGridWidget,
  DS,
  forceAutoFill,
  keepLastBoolean,
  RenderChevron,
  ...rest
}) {
  const style = rest.class || "";
  const datagridWidgetRef = useRef(null);
  const datagridRowsRef = useRef([]);
  const [tableContent, setTableContent] = useState(null);
  const [canRender, setCanRender] = useState(false);
  const [templateColumns, setTemplateColumns] = useState(null);
  const [screenMode, setScreenMode] = useState(null);
  const [maxColumns, setMaxColumns] = useState(100);
  const [widgetLoaded, setWidgetLoaded] = useState(false);
  const config = {
    // attributes: true,
    // attributeOldValue: true,
    childList: true,
    // This is a must have for the observer with subtree
    subtree: true // Set to true if changes must also be observed in descendants.
  };
  const screenSizeCheck = () => {
    const breakpointsMap = breakpoints.reduce((map, breakpoint) => {
      map[breakpoint.for] = breakpoint;
      return map;
    }, {});
    const {
      mobile,
      tablet,
      desktop
    } = breakpointsMap;
    const width = window.innerWidth;
    if (mobile !== undefined && width <= mobile.value) {
      setScreenMode("mobile");
      setMaxColumns(mobile.columns);
    } else if (tablet !== undefined && width <= tablet.value) {
      setScreenMode("tablet");
      setMaxColumns(tablet.columns);
    } else if (desktop !== undefined && width <= desktop.value) {
      setScreenMode("desktop");
      setMaxColumns(desktop.columns);
    } else {
      setScreenMode("large-desktop");
      setMaxColumns(100);
    }
  };
  const setGridColumns = () => {
    console.info({
      templateColumns
    });
    if (!templateColumns) {
      return;
    }
    const columnArray = templateColumns.replace("grid-template-columns: ", "").split(/ (?![^()]*\))/);
    const maxColumnArray = columnArray.slice(0, columnArray.length - (columnArray.length - maxColumns) + (keepLastBoolean ? -1 : 0));
    if (keepLastBoolean) {
      maxColumnArray.push("fit-content(100%)");
    }
    if (RenderChevron === "right") {
      maxColumnArray.push("fit-content(100%)");
    } else {
      maxColumnArray.unshift("fit-content(100%)");
    }
    if (forceAutoFill) {
      maxColumnArray.splice(2, 1, "1fr");
    }
    if (tableContent) {
      tableContent.setAttribute("style", `grid-template-columns: ${maxColumnArray.join(" ").replace(";", "")};`);
    }
  };
  const toggleTrCollapse = (event, chevronBtn) => {
    const notCollapsed = [...document.querySelectorAll(".tr-resp-collapsible:not(.tr-resp-collapsible--collapsed)")];
    if (notCollapsed.length) {
      notCollapsed.forEach(chevronRow => {
        const rowBtn = chevronRow.parentElement.querySelector(".btn-td-resp-collapse");
        if (rowBtn !== chevronBtn) {
          chevronRow.classList.toggle("tr-resp-collapsible--collapsed");
          chevronRow.parentElement.querySelector(".btn-td-resp-collapse").classList.toggle("btn-td-resp-collapse--active");
        }
      });
    }
    chevronBtn.classList.toggle("btn-td-resp-collapse--active");
    event.target.closest(".tr").querySelector(".tr-resp-collapsible").classList.toggle("tr-resp-collapsible--collapsed");
  };

  // Check the column to insert the chevron
  const renderChevron = row => {
    // Check first TH if there is no chevron present
    if (!row.querySelector(".th.chevron-th")) {
      const selectTH = RenderChevron === "left" ? row.querySelector(".th") : row.querySelector(`.th:nth-child(${maxColumns + 1})`);
      const extraTH = `<div class="th chevron-th" role="columnheader"><div class="column-container">&nbsp;</div></div>`;
      if (selectTH && selectTH.querySelector(".td-custom-content") && RenderChevron === "left") {
        selectTH.insertAdjacentHTML("afterend", extraTH);
      } else if (selectTH) {
        selectTH.insertAdjacentHTML("beforebegin", extraTH);
      }
    }

    // Check first TD if there is no chevron present
    if (!row.querySelector(".td.chevron-td")) {
      const selectTD = RenderChevron === "left" ? row.querySelector(".td") : row.querySelector(`.td:nth-child(${maxColumns + 1})`);
      const borderClass = row.querySelector(".td-borders") ? "td-borders " : "";
      const clickableClass = row.querySelector(".td.clickable") ? "clickable" : "";
      const extraTD = `<div class="td chevron-td btn-td-resp-collapse ${borderClass}${clickableClass}" role="gridcell"><div class="td-custom-content"><svg height="16" width="16" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" fill="currentColor"><path d="M8.00004 11.1369C8.21033 11.1369 8.38741 11.0539 8.54789 10.8934L12.4935 6.85368C12.6208 6.72087 12.6872 6.56592 12.6872 6.37777C12.6872 5.9904 12.3829 5.68604 12.0066 5.68604C11.8239 5.68604 11.6469 5.76351 11.5085 5.90186L8.00557 9.50439L4.49158 5.90186C4.35876 5.76904 4.18722 5.68604 3.99353 5.68604C3.61723 5.68604 3.31287 5.9904 3.31287 6.37777C3.31287 6.56038 3.38481 6.72087 3.51208 6.85368L7.45772 10.8934C7.62374 11.0594 7.79529 11.1369 8.00004 11.1369Z"/></svg></div></div>`;
      if (selectTD && selectTD.querySelector(".td-custom-content") && RenderChevron === "left") {
        selectTD.insertAdjacentHTML("afterend", extraTD);
      } else if (selectTD) {
        selectTD.insertAdjacentHTML("beforebegin", extraTD);
      }
    }
  };
  const renderCollapsibleDiv = row => {
    const collapsibleDiv = `<div class="tr-resp-collapsible tr-resp-collapsible--collapsed"></div>`;
    if (!row.querySelector(".tr-resp-collapsible")) {
      row.insertAdjacentHTML("beforeend", collapsibleDiv);
    }
  };
  const moveColumnsInsideCollapsibleDiv = row => {
    const endIndex = keepLastBoolean ? -1 : 0;
    const THs = [...row.querySelectorAll(".th")];
    if (THs.length) {
      const startIndex = THs.length - (THs.length - maxColumns) + (keepLastBoolean ? -1 : 0);
      if (keepLastBoolean) {
        THs.slice(startIndex, endIndex).forEach(TH => {
          TH.classList.add("hidden");
        });
      } else {
        THs.slice(startIndex).forEach(TH => {
          TH.classList.add("hidden");
        });
      }
    }
    const TDs = [...row.querySelectorAll(".td")];
    if (TDs.length) {
      const startIndex = TDs.length - (TDs.length - maxColumns) + (keepLastBoolean ? -1 : 0);
      if (keepLastBoolean) {
        TDs.slice(startIndex, endIndex).forEach((TD, index) => {
          TD.classList.add("hidden");
          const headers = [...datagridWidgetRef.current.querySelectorAll('.widget-datagrid .tr[role="row"]:first-child .th.hidden')];
          const collapsible = row.querySelector(".tr-resp-collapsible");
          const collapsibleContent = `<div class="tr-resp-collapsible__item">
                        <p class="td-text text-bold nomargin">${headers[index]?.querySelector("span").innerHTML}</p>
                            <span class="td-text">${TD.querySelector("span")?.innerHTML}</span>
                        </div>`;
          collapsible.insertAdjacentHTML("beforeend", collapsibleContent);
        });
      } else {
        TDs.slice(startIndex).forEach((TD, index) => {
          TD.classList.add("hidden");
          const headers = [...datagridWidgetRef.current.querySelectorAll('.widget-datagrid .tr[role="row"]:first-child .th.hidden')];
          const collapsible = row.querySelector(".tr-resp-collapsible");
          const collapsibleContent = `<div class="tr-resp-collapsible__item">
                    <p class="td-text text-bold nomargin">${headers[index]?.querySelector("span").innerHTML}</p>
                        <span class="td-text">${TD.querySelector("span")?.innerHTML}</span>
                    </div>`;
          collapsible.insertAdjacentHTML("beforeend", collapsibleContent);
        });
      }
    }
  };
  const renderElements = () => {
    // Process each row
    datagridRowsRef.current.forEach(row => {
      renderCollapsibleDiv(row);
      moveColumnsInsideCollapsibleDiv(row);
      renderChevron(row);
    });
    const chevronBtns = [...datagridWidgetRef.current.querySelectorAll(".btn-td-resp-collapse")];
    chevronBtns.forEach(chevronBtn => chevronBtn.addEventListener("click", event => toggleTrCollapse(event, chevronBtn)));
  };
  const resetCollapsibles = () => {
    const allCollapsibles = [...(datagridWidgetRef.current?.querySelectorAll(".tr-resp-collapsible") || [])];
    allCollapsibles.forEach(collapsible => collapsible.remove());
  };
  const resetHiddenColumns = () => {
    const hiddenColumns = [...datagridWidgetRef.current?.querySelectorAll(".th.hidden, .td.hidden")];
    hiddenColumns.forEach(hiddenColumn => hiddenColumn.classList.remove("hidden"));
  };
  const resetChevrons = () => {
    const rows = [...datagridWidgetRef.current.querySelectorAll('.tr[role="row"]')];
    rows.forEach(row => {
      row.querySelector(".th.chevron-th")?.remove();
      row.querySelector(".td.chevron-td")?.remove();
    });
  };
  const onSort = () => {
    setTimeout(() => {
      resetCollapsibles();
      resetHiddenColumns();
      resetChevrons();
      renderElements();
    }, 100);
  };
  useEffect(() => {
    if (canRender && screenMode && datagridRowsRef.current.length) {
      const headers = [...datagridRowsRef.current[0].querySelectorAll(".th")];

      // For desktop leave / restore default. For other situations update to mobile / tablet columns
      if (screenMode === "large-desktop") {
        if (tableContent) {
          tableContent?.setAttribute("style", templateColumns);
          resetCollapsibles();
          resetHiddenColumns();
          resetChevrons();
        }
      } else {
        if (tableContent) {
          setGridColumns();
          resetCollapsibles();
          resetHiddenColumns();
          resetChevrons();
          renderElements();
          headers.forEach(header => header.addEventListener("click", onSort));
        }
      }
    }

    // Detect a change in Data grid 2 after the initial rendering of everything
    const observer = new MutationObserver(() => {
      observer.disconnect();
      if (datagridRowsRef.current !== datagridWidgetRef.current.querySelectorAll(".tr[role=row]")) {
        datagridRowsRef.current = [...datagridWidgetRef.current.querySelectorAll(".tr[role=row]")];
        if (screenMode !== "large-desktop") {
          resetCollapsibles();
          resetHiddenColumns();
          resetChevrons();
          renderElements();
        }
      }
      observer.observe(datagridWidgetRef.current, config);
    });
    if (datagridWidgetRef && datagridWidgetRef.current) {
      observer.observe(datagridWidgetRef.current, config);
    }
    return () => observer.disconnect();
  });
  useEffect(() => {
    if (DS && DS.status === "available" && widgetLoaded === true) {
      if (datagridRowsRef.current !== datagridWidgetRef.current.querySelectorAll(".tr[role=row]")) {
        datagridRowsRef.current = [...datagridWidgetRef.current.querySelectorAll(".tr[role=row]")];
        setTimeout(() => {
          if (screenMode !== "large-desktop") {
            resetCollapsibles();
            resetHiddenColumns();
            resetChevrons();
            renderElements();
          }
        }, 200);
      }
    }
  });
  useEffect(() => {
    const observer = new MutationObserver(() => {
      observer.disconnect();
      if (datagridWidgetRef.current) {
        setTableContent(datagridWidgetRef.current.querySelector(".widget-datagrid .widget-datagrid-grid.table"));
      }
      observer.observe(datagridWidgetRef.current, config);
    });
    if (datagridWidgetRef && datagridWidgetRef.current) {
      observer.observe(datagridWidgetRef.current, config);
    }
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (tableContent) {
      setTemplateColumns(tableContent.getAttribute("style"));
      screenSizeCheck();
      setCanRender(true);
    }
  }, [tableContent]);
  useEffect(() => {
    if (canRender) {
      screenSizeCheck();
      window.addEventListener("resize", screenSizeCheck);
      setWidgetLoaded(true);
      return () => window.removeEventListener("resize", screenSizeCheck);
    }
  }, [canRender]);
  return /*#__PURE__*/jsx("div", {
    className: `responsive-datagrid ${style}`,
    ref: datagridWidgetRef,
    children: dataGridWidget
  });
}

export { ResponsiveDatagridTwo };
//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiUmVzcG9uc2l2ZURhdGFncmlkVHdvLm1qcyIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vc3JjL1Jlc3BvbnNpdmVEYXRhZ3JpZFR3by5qc3giXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IFwiLi91aS9SZXNwb25zaXZlRGF0YWdyaWRUd28uY3NzXCI7XG5pbXBvcnQgeyB1c2VFZmZlY3QsIHVzZVJlZiwgdXNlU3RhdGUgfSBmcm9tIFwicmVhY3RcIjtcblxuZXhwb3J0IGZ1bmN0aW9uIFJlc3BvbnNpdmVEYXRhZ3JpZFR3byh7XG4gICAgYnJlYWtwb2ludHMsXG4gICAgZGF0YUdyaWRXaWRnZXQsXG4gICAgRFMsXG4gICAgZm9yY2VBdXRvRmlsbCxcbiAgICBrZWVwTGFzdEJvb2xlYW4sXG4gICAgUmVuZGVyQ2hldnJvbixcbiAgICAuLi5yZXN0XG59KSB7XG4gICAgY29uc3Qgc3R5bGUgPSByZXN0LmNsYXNzIHx8IFwiXCI7XG4gICAgY29uc3QgZGF0YWdyaWRXaWRnZXRSZWYgPSB1c2VSZWYobnVsbCk7XG4gICAgY29uc3QgZGF0YWdyaWRSb3dzUmVmID0gdXNlUmVmKFtdKTtcbiAgICBjb25zdCBbdGFibGVDb250ZW50LCBzZXRUYWJsZUNvbnRlbnRdID0gdXNlU3RhdGUobnVsbCk7XG4gICAgY29uc3QgW2NhblJlbmRlciwgc2V0Q2FuUmVuZGVyXSA9IHVzZVN0YXRlKGZhbHNlKTtcbiAgICBjb25zdCBbdGVtcGxhdGVDb2x1bW5zLCBzZXRUZW1wbGF0ZUNvbHVtbnNdID0gdXNlU3RhdGUobnVsbCk7XG4gICAgY29uc3QgW3NjcmVlbk1vZGUsIHNldFNjcmVlbk1vZGVdID0gdXNlU3RhdGUobnVsbCk7XG4gICAgY29uc3QgW21heENvbHVtbnMsIHNldE1heENvbHVtbnNdID0gdXNlU3RhdGUoMTAwKTtcbiAgICBjb25zdCBbd2lkZ2V0TG9hZGVkLCBzZXRXaWRnZXRMb2FkZWRdID0gdXNlU3RhdGUoZmFsc2UpO1xuICAgIGNvbnN0IGNvbmZpZyA9IHtcbiAgICAgICAgLy8gYXR0cmlidXRlczogdHJ1ZSxcbiAgICAgICAgLy8gYXR0cmlidXRlT2xkVmFsdWU6IHRydWUsXG4gICAgICAgIGNoaWxkTGlzdDogdHJ1ZSwgLy8gVGhpcyBpcyBhIG11c3QgaGF2ZSBmb3IgdGhlIG9ic2VydmVyIHdpdGggc3VidHJlZVxuICAgICAgICBzdWJ0cmVlOiB0cnVlIC8vIFNldCB0byB0cnVlIGlmIGNoYW5nZXMgbXVzdCBhbHNvIGJlIG9ic2VydmVkIGluIGRlc2NlbmRhbnRzLlxuICAgIH07XG5cbiAgICBjb25zdCBzY3JlZW5TaXplQ2hlY2sgPSAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGJyZWFrcG9pbnRzTWFwID0gYnJlYWtwb2ludHMucmVkdWNlKChtYXAsIGJyZWFrcG9pbnQpID0+IHtcbiAgICAgICAgICAgIG1hcFticmVha3BvaW50LmZvcl0gPSBicmVha3BvaW50O1xuICAgICAgICAgICAgcmV0dXJuIG1hcDtcbiAgICAgICAgfSwge30pO1xuICAgICAgICBjb25zdCB7IG1vYmlsZSwgdGFibGV0LCBkZXNrdG9wIH0gPSBicmVha3BvaW50c01hcDtcbiAgICAgICAgY29uc3Qgd2lkdGggPSB3aW5kb3cuaW5uZXJXaWR0aDtcblxuICAgICAgICBpZiAobW9iaWxlICE9PSB1bmRlZmluZWQgJiYgd2lkdGggPD0gbW9iaWxlLnZhbHVlKSB7XG4gICAgICAgICAgICBzZXRTY3JlZW5Nb2RlKFwibW9iaWxlXCIpO1xuICAgICAgICAgICAgc2V0TWF4Q29sdW1ucyhtb2JpbGUuY29sdW1ucyk7XG4gICAgICAgIH0gZWxzZSBpZiAodGFibGV0ICE9PSB1bmRlZmluZWQgJiYgd2lkdGggPD0gdGFibGV0LnZhbHVlKSB7XG4gICAgICAgICAgICBzZXRTY3JlZW5Nb2RlKFwidGFibGV0XCIpO1xuICAgICAgICAgICAgc2V0TWF4Q29sdW1ucyh0YWJsZXQuY29sdW1ucyk7XG4gICAgICAgIH0gZWxzZSBpZiAoZGVza3RvcCAhPT0gdW5kZWZpbmVkICYmIHdpZHRoIDw9IGRlc2t0b3AudmFsdWUpIHtcbiAgICAgICAgICAgIHNldFNjcmVlbk1vZGUoXCJkZXNrdG9wXCIpO1xuICAgICAgICAgICAgc2V0TWF4Q29sdW1ucyhkZXNrdG9wLmNvbHVtbnMpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgc2V0U2NyZWVuTW9kZShcImxhcmdlLWRlc2t0b3BcIik7XG4gICAgICAgICAgICBzZXRNYXhDb2x1bW5zKDEwMCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBzZXRHcmlkQ29sdW1ucyA9ICgpID0+IHtcbiAgICAgICAgY29uc29sZS5pbmZvKHsgdGVtcGxhdGVDb2x1bW5zIH0pO1xuICAgICAgICBpZiAoIXRlbXBsYXRlQ29sdW1ucykge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgY29sdW1uQXJyYXkgPSB0ZW1wbGF0ZUNvbHVtbnMucmVwbGFjZShcImdyaWQtdGVtcGxhdGUtY29sdW1uczogXCIsIFwiXCIpLnNwbGl0KC8gKD8hW14oKV0qXFwpKS8pO1xuICAgICAgICBjb25zdCBtYXhDb2x1bW5BcnJheSA9IGNvbHVtbkFycmF5LnNsaWNlKFxuICAgICAgICAgICAgMCxcbiAgICAgICAgICAgIGNvbHVtbkFycmF5Lmxlbmd0aCAtIChjb2x1bW5BcnJheS5sZW5ndGggLSBtYXhDb2x1bW5zKSArIChrZWVwTGFzdEJvb2xlYW4gPyAtMSA6IDApXG4gICAgICAgICk7XG5cbiAgICAgICAgaWYgKGtlZXBMYXN0Qm9vbGVhbikge1xuICAgICAgICAgICAgbWF4Q29sdW1uQXJyYXkucHVzaChcImZpdC1jb250ZW50KDEwMCUpXCIpO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKFJlbmRlckNoZXZyb24gPT09IFwicmlnaHRcIikge1xuICAgICAgICAgICAgbWF4Q29sdW1uQXJyYXkucHVzaChcImZpdC1jb250ZW50KDEwMCUpXCIpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgbWF4Q29sdW1uQXJyYXkudW5zaGlmdChcImZpdC1jb250ZW50KDEwMCUpXCIpO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKGZvcmNlQXV0b0ZpbGwpIHtcbiAgICAgICAgICAgIG1heENvbHVtbkFycmF5LnNwbGljZSgyLCAxLCBcIjFmclwiKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICh0YWJsZUNvbnRlbnQpIHtcbiAgICAgICAgICAgIHRhYmxlQ29udGVudC5zZXRBdHRyaWJ1dGUoXCJzdHlsZVwiLCBgZ3JpZC10ZW1wbGF0ZS1jb2x1bW5zOiAke21heENvbHVtbkFycmF5LmpvaW4oXCIgXCIpLnJlcGxhY2UoXCI7XCIsIFwiXCIpfTtgKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHRvZ2dsZVRyQ29sbGFwc2UgPSAoZXZlbnQsIGNoZXZyb25CdG4pID0+IHtcbiAgICAgICAgY29uc3Qgbm90Q29sbGFwc2VkID0gW1xuICAgICAgICAgICAgLi4uZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbChcIi50ci1yZXNwLWNvbGxhcHNpYmxlOm5vdCgudHItcmVzcC1jb2xsYXBzaWJsZS0tY29sbGFwc2VkKVwiKVxuICAgICAgICBdO1xuICAgICAgICBpZiAobm90Q29sbGFwc2VkLmxlbmd0aCkge1xuICAgICAgICAgICAgbm90Q29sbGFwc2VkLmZvckVhY2goY2hldnJvblJvdyA9PiB7XG4gICAgICAgICAgICAgICAgY29uc3Qgcm93QnRuID0gY2hldnJvblJvdy5wYXJlbnRFbGVtZW50LnF1ZXJ5U2VsZWN0b3IoXCIuYnRuLXRkLXJlc3AtY29sbGFwc2VcIik7XG4gICAgICAgICAgICAgICAgaWYgKHJvd0J0biAhPT0gY2hldnJvbkJ0bikge1xuICAgICAgICAgICAgICAgICAgICBjaGV2cm9uUm93LmNsYXNzTGlzdC50b2dnbGUoXCJ0ci1yZXNwLWNvbGxhcHNpYmxlLS1jb2xsYXBzZWRcIik7XG4gICAgICAgICAgICAgICAgICAgIGNoZXZyb25Sb3cucGFyZW50RWxlbWVudFxuICAgICAgICAgICAgICAgICAgICAgICAgLnF1ZXJ5U2VsZWN0b3IoXCIuYnRuLXRkLXJlc3AtY29sbGFwc2VcIilcbiAgICAgICAgICAgICAgICAgICAgICAgIC5jbGFzc0xpc3QudG9nZ2xlKFwiYnRuLXRkLXJlc3AtY29sbGFwc2UtLWFjdGl2ZVwiKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNoZXZyb25CdG4uY2xhc3NMaXN0LnRvZ2dsZShcImJ0bi10ZC1yZXNwLWNvbGxhcHNlLS1hY3RpdmVcIik7XG4gICAgICAgIGV2ZW50LnRhcmdldFxuICAgICAgICAgICAgLmNsb3Nlc3QoXCIudHJcIilcbiAgICAgICAgICAgIC5xdWVyeVNlbGVjdG9yKFwiLnRyLXJlc3AtY29sbGFwc2libGVcIilcbiAgICAgICAgICAgIC5jbGFzc0xpc3QudG9nZ2xlKFwidHItcmVzcC1jb2xsYXBzaWJsZS0tY29sbGFwc2VkXCIpO1xuICAgIH1cblxuICAgIC8vIENoZWNrIHRoZSBjb2x1bW4gdG8gaW5zZXJ0IHRoZSBjaGV2cm9uXG4gICAgY29uc3QgcmVuZGVyQ2hldnJvbiA9IChyb3cpID0+IHtcbiAgICAgICAgLy8gQ2hlY2sgZmlyc3QgVEggaWYgdGhlcmUgaXMgbm8gY2hldnJvbiBwcmVzZW50XG4gICAgICAgIGlmICghcm93LnF1ZXJ5U2VsZWN0b3IoXCIudGguY2hldnJvbi10aFwiKSkge1xuICAgICAgICAgICAgY29uc3Qgc2VsZWN0VEggPVxuICAgICAgICAgICAgICAgIFJlbmRlckNoZXZyb24gPT09IFwibGVmdFwiXG4gICAgICAgICAgICAgICAgICAgID8gcm93LnF1ZXJ5U2VsZWN0b3IoXCIudGhcIilcbiAgICAgICAgICAgICAgICAgICAgOiByb3cucXVlcnlTZWxlY3RvcihgLnRoOm50aC1jaGlsZCgke21heENvbHVtbnMgKyAxfSlgKTtcbiAgICAgICAgICAgIGNvbnN0IGV4dHJhVEggPSBgPGRpdiBjbGFzcz1cInRoIGNoZXZyb24tdGhcIiByb2xlPVwiY29sdW1uaGVhZGVyXCI+PGRpdiBjbGFzcz1cImNvbHVtbi1jb250YWluZXJcIj4mbmJzcDs8L2Rpdj48L2Rpdj5gO1xuICAgICAgICAgICAgaWYgKHNlbGVjdFRIICYmIHNlbGVjdFRILnF1ZXJ5U2VsZWN0b3IoXCIudGQtY3VzdG9tLWNvbnRlbnRcIikgJiYgUmVuZGVyQ2hldnJvbiA9PT0gXCJsZWZ0XCIpIHtcbiAgICAgICAgICAgICAgICBzZWxlY3RUSC5pbnNlcnRBZGphY2VudEhUTUwoXCJhZnRlcmVuZFwiLCBleHRyYVRIKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoc2VsZWN0VEgpIHtcbiAgICAgICAgICAgICAgICBzZWxlY3RUSC5pbnNlcnRBZGphY2VudEhUTUwoXCJiZWZvcmViZWdpblwiLCBleHRyYVRIKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIENoZWNrIGZpcnN0IFREIGlmIHRoZXJlIGlzIG5vIGNoZXZyb24gcHJlc2VudFxuICAgICAgICBpZiAoIXJvdy5xdWVyeVNlbGVjdG9yKFwiLnRkLmNoZXZyb24tdGRcIikpIHtcbiAgICAgICAgICAgIGNvbnN0IHNlbGVjdFREID1cbiAgICAgICAgICAgICAgICBSZW5kZXJDaGV2cm9uID09PSBcImxlZnRcIlxuICAgICAgICAgICAgICAgICAgICA/IHJvdy5xdWVyeVNlbGVjdG9yKFwiLnRkXCIpXG4gICAgICAgICAgICAgICAgICAgIDogcm93LnF1ZXJ5U2VsZWN0b3IoYC50ZDpudGgtY2hpbGQoJHttYXhDb2x1bW5zICsgMX0pYCk7XG4gICAgICAgICAgICBjb25zdCBib3JkZXJDbGFzcyA9IHJvdy5xdWVyeVNlbGVjdG9yKFwiLnRkLWJvcmRlcnNcIikgPyBcInRkLWJvcmRlcnMgXCIgOiBcIlwiO1xuICAgICAgICAgICAgY29uc3QgY2xpY2thYmxlQ2xhc3MgPSByb3cucXVlcnlTZWxlY3RvcihcIi50ZC5jbGlja2FibGVcIikgPyBcImNsaWNrYWJsZVwiIDogXCJcIjtcbiAgICAgICAgICAgIGNvbnN0IGV4dHJhVEQgPSBgPGRpdiBjbGFzcz1cInRkIGNoZXZyb24tdGQgYnRuLXRkLXJlc3AtY29sbGFwc2UgJHtib3JkZXJDbGFzc30ke2NsaWNrYWJsZUNsYXNzfVwiIHJvbGU9XCJncmlkY2VsbFwiPjxkaXYgY2xhc3M9XCJ0ZC1jdXN0b20tY29udGVudFwiPjxzdmcgaGVpZ2h0PVwiMTZcIiB3aWR0aD1cIjE2XCIgdmlld0JveD1cIjAgMCAxNiAxNlwiIHhtbG5zPVwiaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmdcIiBmaWxsPVwiY3VycmVudENvbG9yXCI+PHBhdGggZD1cIk04LjAwMDA0IDExLjEzNjlDOC4yMTAzMyAxMS4xMzY5IDguMzg3NDEgMTEuMDUzOSA4LjU0Nzg5IDEwLjg5MzRMMTIuNDkzNSA2Ljg1MzY4QzEyLjYyMDggNi43MjA4NyAxMi42ODcyIDYuNTY1OTIgMTIuNjg3MiA2LjM3Nzc3QzEyLjY4NzIgNS45OTA0IDEyLjM4MjkgNS42ODYwNCAxMi4wMDY2IDUuNjg2MDRDMTEuODIzOSA1LjY4NjA0IDExLjY0NjkgNS43NjM1MSAxMS41MDg1IDUuOTAxODZMOC4wMDU1NyA5LjUwNDM5TDQuNDkxNTggNS45MDE4NkM0LjM1ODc2IDUuNzY5MDQgNC4xODcyMiA1LjY4NjA0IDMuOTkzNTMgNS42ODYwNEMzLjYxNzIzIDUuNjg2MDQgMy4zMTI4NyA1Ljk5MDQgMy4zMTI4NyA2LjM3Nzc3QzMuMzEyODcgNi41NjAzOCAzLjM4NDgxIDYuNzIwODcgMy41MTIwOCA2Ljg1MzY4TDcuNDU3NzIgMTAuODkzNEM3LjYyMzc0IDExLjA1OTQgNy43OTUyOSAxMS4xMzY5IDguMDAwMDQgMTEuMTM2OVpcIi8+PC9zdmc+PC9kaXY+PC9kaXY+YDtcbiAgICAgICAgICAgIGlmIChzZWxlY3RURCAmJiBzZWxlY3RURC5xdWVyeVNlbGVjdG9yKFwiLnRkLWN1c3RvbS1jb250ZW50XCIpICYmIFJlbmRlckNoZXZyb24gPT09IFwibGVmdFwiKSB7XG4gICAgICAgICAgICAgICAgc2VsZWN0VEQuaW5zZXJ0QWRqYWNlbnRIVE1MKFwiYWZ0ZXJlbmRcIiwgZXh0cmFURCk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKHNlbGVjdFREKSB7XG4gICAgICAgICAgICAgICAgc2VsZWN0VEQuaW5zZXJ0QWRqYWNlbnRIVE1MKFwiYmVmb3JlYmVnaW5cIiwgZXh0cmFURCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCByZW5kZXJDb2xsYXBzaWJsZURpdiA9IChyb3cpID0+IHtcbiAgICAgICAgY29uc3QgY29sbGFwc2libGVEaXYgPSBgPGRpdiBjbGFzcz1cInRyLXJlc3AtY29sbGFwc2libGUgdHItcmVzcC1jb2xsYXBzaWJsZS0tY29sbGFwc2VkXCI+PC9kaXY+YDtcbiAgICAgICAgaWYgKCFyb3cucXVlcnlTZWxlY3RvcihcIi50ci1yZXNwLWNvbGxhcHNpYmxlXCIpKSB7XG4gICAgICAgICAgICByb3cuaW5zZXJ0QWRqYWNlbnRIVE1MKFwiYmVmb3JlZW5kXCIsIGNvbGxhcHNpYmxlRGl2KTtcbiAgICAgICAgfVxuICAgIH07XG5cbiAgICBjb25zdCBtb3ZlQ29sdW1uc0luc2lkZUNvbGxhcHNpYmxlRGl2ID0gKHJvdykgPT4ge1xuICAgICAgICBjb25zdCBlbmRJbmRleCA9IGtlZXBMYXN0Qm9vbGVhbiA/IC0xIDogMDtcbiAgICAgICAgY29uc3QgVEhzID0gWy4uLnJvdy5xdWVyeVNlbGVjdG9yQWxsKFwiLnRoXCIpXTtcblxuICAgICAgICBpZiAoVEhzLmxlbmd0aCkge1xuICAgICAgICAgICAgY29uc3Qgc3RhcnRJbmRleCA9IFRIcy5sZW5ndGggLSAoVEhzLmxlbmd0aCAtIG1heENvbHVtbnMpICsgKGtlZXBMYXN0Qm9vbGVhbiA/IC0xIDogMCk7XG5cbiAgICAgICAgICAgIGlmIChrZWVwTGFzdEJvb2xlYW4pIHtcbiAgICAgICAgICAgICAgICBUSHMuc2xpY2Uoc3RhcnRJbmRleCwgZW5kSW5kZXgpLmZvckVhY2goVEggPT4ge1xuICAgICAgICAgICAgICAgICAgICBUSC5jbGFzc0xpc3QuYWRkKFwiaGlkZGVuXCIpO1xuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBUSHMuc2xpY2Uoc3RhcnRJbmRleCkuZm9yRWFjaChUSCA9PiB7XG4gICAgICAgICAgICAgICAgICAgIFRILmNsYXNzTGlzdC5hZGQoXCJoaWRkZW5cIik7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBURHMgPSBbLi4ucm93LnF1ZXJ5U2VsZWN0b3JBbGwoXCIudGRcIildO1xuICAgICAgICBpZiAoVERzLmxlbmd0aCkge1xuICAgICAgICAgICAgY29uc3Qgc3RhcnRJbmRleCA9IFREcy5sZW5ndGggLSAoVERzLmxlbmd0aCAtIG1heENvbHVtbnMpICsgKGtlZXBMYXN0Qm9vbGVhbiA/IC0xIDogMCk7XG5cbiAgICAgICAgICAgIGlmIChrZWVwTGFzdEJvb2xlYW4pIHtcbiAgICAgICAgICAgICAgICBURHMuc2xpY2Uoc3RhcnRJbmRleCwgZW5kSW5kZXgpLmZvckVhY2goKFRELCBpbmRleCkgPT4ge1xuICAgICAgICAgICAgICAgICAgICBURC5jbGFzc0xpc3QuYWRkKFwiaGlkZGVuXCIpO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBoZWFkZXJzID0gW1xuICAgICAgICAgICAgICAgICAgICAgICAgLi4uZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudC5xdWVyeVNlbGVjdG9yQWxsKFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICcud2lkZ2V0LWRhdGFncmlkIC50cltyb2xlPVwicm93XCJdOmZpcnN0LWNoaWxkIC50aC5oaWRkZW4nXG4gICAgICAgICAgICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgICAgICAgIF07XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGNvbGxhcHNpYmxlID0gcm93LnF1ZXJ5U2VsZWN0b3IoXCIudHItcmVzcC1jb2xsYXBzaWJsZVwiKTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgY29sbGFwc2libGVDb250ZW50ID0gYDxkaXYgY2xhc3M9XCJ0ci1yZXNwLWNvbGxhcHNpYmxlX19pdGVtXCI+XG4gICAgICAgICAgICAgICAgICAgICAgICA8cCBjbGFzcz1cInRkLXRleHQgdGV4dC1ib2xkIG5vbWFyZ2luXCI+JHtoZWFkZXJzW2luZGV4XT8ucXVlcnlTZWxlY3RvcihcInNwYW5cIikuaW5uZXJIVE1MfTwvcD5cbiAgICAgICAgICAgICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRkLXRleHRcIj4ke1RELnF1ZXJ5U2VsZWN0b3IoXCJzcGFuXCIpPy5pbm5lckhUTUx9PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICAgICAgPC9kaXY+YDtcbiAgICAgICAgICAgICAgICAgICAgY29sbGFwc2libGUuaW5zZXJ0QWRqYWNlbnRIVE1MKFwiYmVmb3JlZW5kXCIsIGNvbGxhcHNpYmxlQ29udGVudCk7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIFREcy5zbGljZShzdGFydEluZGV4KS5mb3JFYWNoKChURCwgaW5kZXgpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgVEQuY2xhc3NMaXN0LmFkZChcImhpZGRlblwiKTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgaGVhZGVycyA9IFtcbiAgICAgICAgICAgICAgICAgICAgICAgIC4uLmRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQucXVlcnlTZWxlY3RvckFsbChcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAnLndpZGdldC1kYXRhZ3JpZCAudHJbcm9sZT1cInJvd1wiXTpmaXJzdC1jaGlsZCAudGguaGlkZGVuJ1xuICAgICAgICAgICAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgICAgICAgICBdO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBjb2xsYXBzaWJsZSA9IHJvdy5xdWVyeVNlbGVjdG9yKFwiLnRyLXJlc3AtY29sbGFwc2libGVcIik7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGNvbGxhcHNpYmxlQ29udGVudCA9IGA8ZGl2IGNsYXNzPVwidHItcmVzcC1jb2xsYXBzaWJsZV9faXRlbVwiPlxuICAgICAgICAgICAgICAgICAgICA8cCBjbGFzcz1cInRkLXRleHQgdGV4dC1ib2xkIG5vbWFyZ2luXCI+JHtoZWFkZXJzW2luZGV4XT8ucXVlcnlTZWxlY3RvcihcInNwYW5cIikuaW5uZXJIVE1MfTwvcD5cbiAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGQtdGV4dFwiPiR7VEQucXVlcnlTZWxlY3RvcihcInNwYW5cIik/LmlubmVySFRNTH08L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgIDwvZGl2PmA7XG4gICAgICAgICAgICAgICAgICAgIGNvbGxhcHNpYmxlLmluc2VydEFkamFjZW50SFRNTChcImJlZm9yZWVuZFwiLCBjb2xsYXBzaWJsZUNvbnRlbnQpO1xuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgcmVuZGVyRWxlbWVudHMgPSAoKSA9PiB7XG4gICAgICAgIC8vIFByb2Nlc3MgZWFjaCByb3dcbiAgICAgICAgZGF0YWdyaWRSb3dzUmVmLmN1cnJlbnQuZm9yRWFjaChyb3cgPT4ge1xuICAgICAgICAgICAgcmVuZGVyQ29sbGFwc2libGVEaXYocm93KTtcbiAgICAgICAgICAgIG1vdmVDb2x1bW5zSW5zaWRlQ29sbGFwc2libGVEaXYocm93KTtcbiAgICAgICAgICAgIHJlbmRlckNoZXZyb24ocm93KTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgY29uc3QgY2hldnJvbkJ0bnMgPSBbLi4uZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudC5xdWVyeVNlbGVjdG9yQWxsKFwiLmJ0bi10ZC1yZXNwLWNvbGxhcHNlXCIpXTtcbiAgICAgICAgY2hldnJvbkJ0bnMuZm9yRWFjaChjaGV2cm9uQnRuID0+XG4gICAgICAgICAgICBjaGV2cm9uQnRuLmFkZEV2ZW50TGlzdGVuZXIoXCJjbGlja1wiLCBldmVudCA9PiB0b2dnbGVUckNvbGxhcHNlKGV2ZW50LCBjaGV2cm9uQnRuKSlcbiAgICAgICAgKTtcbiAgICB9XG5cbiAgICBjb25zdCByZXNldENvbGxhcHNpYmxlcyA9ICgpID0+IHtcbiAgICAgICAgY29uc3QgYWxsQ29sbGFwc2libGVzID0gWy4uLihkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50Py5xdWVyeVNlbGVjdG9yQWxsKFwiLnRyLXJlc3AtY29sbGFwc2libGVcIikgfHwgW10pXTtcbiAgICAgICAgYWxsQ29sbGFwc2libGVzLmZvckVhY2goY29sbGFwc2libGUgPT4gY29sbGFwc2libGUucmVtb3ZlKCkpO1xuICAgIH1cblxuICAgIGNvbnN0IHJlc2V0SGlkZGVuQ29sdW1ucyA9ICgpID0+IHtcbiAgICAgICAgY29uc3QgaGlkZGVuQ29sdW1ucyA9IFsuLi5kYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50Py5xdWVyeVNlbGVjdG9yQWxsKFwiLnRoLmhpZGRlbiwgLnRkLmhpZGRlblwiKV07XG4gICAgICAgIGhpZGRlbkNvbHVtbnMuZm9yRWFjaChoaWRkZW5Db2x1bW4gPT4gaGlkZGVuQ29sdW1uLmNsYXNzTGlzdC5yZW1vdmUoXCJoaWRkZW5cIikpO1xuICAgIH1cblxuICAgIGNvbnN0IHJlc2V0Q2hldnJvbnMgPSAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHJvd3MgPSBbLi4uZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudC5xdWVyeVNlbGVjdG9yQWxsKCcudHJbcm9sZT1cInJvd1wiXScpXTtcbiAgICAgICAgcm93cy5mb3JFYWNoKHJvdyA9PiB7XG4gICAgICAgICAgICByb3cucXVlcnlTZWxlY3RvcihcIi50aC5jaGV2cm9uLXRoXCIpPy5yZW1vdmUoKTtcbiAgICAgICAgICAgIHJvdy5xdWVyeVNlbGVjdG9yKFwiLnRkLmNoZXZyb24tdGRcIik/LnJlbW92ZSgpO1xuICAgICAgICB9KTtcbiAgICB9XG5cbiAgICBjb25zdCBvblNvcnQgPSAoKSA9PiB7XG4gICAgICAgIHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgICAgcmVzZXRDb2xsYXBzaWJsZXMoKTtcbiAgICAgICAgICAgIHJlc2V0SGlkZGVuQ29sdW1ucygpO1xuICAgICAgICAgICAgcmVzZXRDaGV2cm9ucygpO1xuICAgICAgICAgICAgcmVuZGVyRWxlbWVudHMoKTtcbiAgICAgICAgfSwgMTAwKTtcbiAgICB9XG5cbiAgICB1c2VFZmZlY3QoKCkgPT4ge1xuICAgICAgICBpZiAoY2FuUmVuZGVyICYmIHNjcmVlbk1vZGUgJiYgZGF0YWdyaWRSb3dzUmVmLmN1cnJlbnQubGVuZ3RoKSB7XG4gICAgICAgICAgICBjb25zdCBoZWFkZXJzID0gWy4uLmRhdGFncmlkUm93c1JlZi5jdXJyZW50WzBdLnF1ZXJ5U2VsZWN0b3JBbGwoXCIudGhcIildO1xuXG4gICAgICAgICAgICAvLyBGb3IgZGVza3RvcCBsZWF2ZSAvIHJlc3RvcmUgZGVmYXVsdC4gRm9yIG90aGVyIHNpdHVhdGlvbnMgdXBkYXRlIHRvIG1vYmlsZSAvIHRhYmxldCBjb2x1bW5zXG4gICAgICAgICAgICBpZiAoc2NyZWVuTW9kZSA9PT0gXCJsYXJnZS1kZXNrdG9wXCIpIHtcbiAgICAgICAgICAgICAgICBpZiAodGFibGVDb250ZW50KSB7XG4gICAgICAgICAgICAgICAgICAgIHRhYmxlQ29udGVudD8uc2V0QXR0cmlidXRlKFwic3R5bGVcIiwgdGVtcGxhdGVDb2x1bW5zKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRDb2xsYXBzaWJsZXMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRIaWRkZW5Db2x1bW5zKCk7XG4gICAgICAgICAgICAgICAgICAgIHJlc2V0Q2hldnJvbnMoKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIGlmICh0YWJsZUNvbnRlbnQpIHtcbiAgICAgICAgICAgICAgICAgICAgc2V0R3JpZENvbHVtbnMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRDb2xsYXBzaWJsZXMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRIaWRkZW5Db2x1bW5zKCk7XG4gICAgICAgICAgICAgICAgICAgIHJlc2V0Q2hldnJvbnMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVuZGVyRWxlbWVudHMoKTtcbiAgICAgICAgICAgICAgICAgICAgaGVhZGVycy5mb3JFYWNoKGhlYWRlciA9PiBoZWFkZXIuYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsIG9uU29ydCkpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIERldGVjdCBhIGNoYW5nZSBpbiBEYXRhIGdyaWQgMiBhZnRlciB0aGUgaW5pdGlhbCByZW5kZXJpbmcgb2YgZXZlcnl0aGluZ1xuICAgICAgICBjb25zdCBvYnNlcnZlciA9IG5ldyBNdXRhdGlvbk9ic2VydmVyKCgpID0+IHtcbiAgICAgICAgICAgIG9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICAgICAgICAgIGlmIChkYXRhZ3JpZFJvd3NSZWYuY3VycmVudCAhPT0gZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudC5xdWVyeVNlbGVjdG9yQWxsKFwiLnRyW3JvbGU9cm93XVwiKSkge1xuICAgICAgICAgICAgICAgIGRhdGFncmlkUm93c1JlZi5jdXJyZW50ID0gWy4uLmRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQucXVlcnlTZWxlY3RvckFsbChcIi50cltyb2xlPXJvd11cIildO1xuICAgICAgICAgICAgICAgIGlmIChzY3JlZW5Nb2RlICE9PSBcImxhcmdlLWRlc2t0b3BcIikge1xuICAgICAgICAgICAgICAgICAgICByZXNldENvbGxhcHNpYmxlcygpO1xuICAgICAgICAgICAgICAgICAgICByZXNldEhpZGRlbkNvbHVtbnMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRDaGV2cm9ucygpO1xuICAgICAgICAgICAgICAgICAgICByZW5kZXJFbGVtZW50cygpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgb2JzZXJ2ZXIub2JzZXJ2ZShkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LCBjb25maWcpO1xuICAgICAgICB9KTtcblxuICAgICAgICBpZiAoZGF0YWdyaWRXaWRnZXRSZWYgJiYgZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudCkge1xuICAgICAgICAgICAgb2JzZXJ2ZXIub2JzZXJ2ZShkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LCBjb25maWcpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuICgpID0+IG9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICB9KTtcblxuICAgIHVzZUVmZmVjdCgoKSA9PiB7XG4gICAgICAgIGlmIChEUyAmJiBEUy5zdGF0dXMgPT09IFwiYXZhaWxhYmxlXCIgJiYgd2lkZ2V0TG9hZGVkID09PSB0cnVlKSB7XG4gICAgICAgICAgICBpZiAoZGF0YWdyaWRSb3dzUmVmLmN1cnJlbnQgIT09IGRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQucXVlcnlTZWxlY3RvckFsbChcIi50cltyb2xlPXJvd11cIikpIHtcbiAgICAgICAgICAgICAgICBkYXRhZ3JpZFJvd3NSZWYuY3VycmVudCA9IFsuLi5kYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LnF1ZXJ5U2VsZWN0b3JBbGwoXCIudHJbcm9sZT1yb3ddXCIpXTtcbiAgICAgICAgICAgICAgICBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKHNjcmVlbk1vZGUgIT09IFwibGFyZ2UtZGVza3RvcFwiKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXNldENvbGxhcHNpYmxlcygpO1xuICAgICAgICAgICAgICAgICAgICAgICAgcmVzZXRIaWRkZW5Db2x1bW5zKCk7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXNldENoZXZyb25zKCk7XG4gICAgICAgICAgICAgICAgICAgICAgICByZW5kZXJFbGVtZW50cygpO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfSwgMjAwKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH0pO1xuXG4gICAgdXNlRWZmZWN0KCgpID0+IHtcbiAgICAgICAgY29uc3Qgb2JzZXJ2ZXIgPSBuZXcgTXV0YXRpb25PYnNlcnZlcigoKSA9PiB7XG4gICAgICAgICAgICBvYnNlcnZlci5kaXNjb25uZWN0KCk7XG4gICAgICAgICAgICBpZiAoZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudCkge1xuICAgICAgICAgICAgICAgIHNldFRhYmxlQ29udGVudChcbiAgICAgICAgICAgICAgICAgICAgZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudC5xdWVyeVNlbGVjdG9yKFwiLndpZGdldC1kYXRhZ3JpZCAud2lkZ2V0LWRhdGFncmlkLWdyaWQudGFibGVcIilcbiAgICAgICAgICAgICAgICApO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgb2JzZXJ2ZXIub2JzZXJ2ZShkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LCBjb25maWcpO1xuICAgICAgICB9KTtcblxuICAgICAgICBpZiAoZGF0YWdyaWRXaWRnZXRSZWYgJiYgZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudCkge1xuICAgICAgICAgICAgb2JzZXJ2ZXIub2JzZXJ2ZShkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LCBjb25maWcpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuICgpID0+IG9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICB9LCBbXSk7XG5cbiAgICB1c2VFZmZlY3QoKCkgPT4ge1xuICAgICAgICBpZiAodGFibGVDb250ZW50KSB7XG4gICAgICAgICAgICBzZXRUZW1wbGF0ZUNvbHVtbnModGFibGVDb250ZW50LmdldEF0dHJpYnV0ZShcInN0eWxlXCIpKTtcbiAgICAgICAgICAgIHNjcmVlblNpemVDaGVjaygpO1xuICAgICAgICAgICAgc2V0Q2FuUmVuZGVyKHRydWUpO1xuICAgICAgICB9XG4gICAgfSwgW3RhYmxlQ29udGVudF0pO1xuXG4gICAgdXNlRWZmZWN0KCgpID0+IHtcbiAgICAgICAgaWYgKGNhblJlbmRlcikge1xuICAgICAgICAgICAgc2NyZWVuU2l6ZUNoZWNrKCk7XG4gICAgICAgICAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcihcInJlc2l6ZVwiLCBzY3JlZW5TaXplQ2hlY2spO1xuICAgICAgICAgICAgc2V0V2lkZ2V0TG9hZGVkKHRydWUpO1xuICAgICAgICAgICAgcmV0dXJuICgpID0+IHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKFwicmVzaXplXCIsIHNjcmVlblNpemVDaGVjayk7XG4gICAgICAgIH1cbiAgICB9LCBbY2FuUmVuZGVyXSk7XG5cbiAgICByZXR1cm4gKFxuICAgICAgICA8ZGl2IGNsYXNzTmFtZT17YHJlc3BvbnNpdmUtZGF0YWdyaWQgJHtzdHlsZX1gfSByZWY9e2RhdGFncmlkV2lkZ2V0UmVmfT5cbiAgICAgICAgICAgIHtkYXRhR3JpZFdpZGdldH1cbiAgICAgICAgPC9kaXY+XG4gICAgKTtcbn1cbiJdLCJuYW1lcyI6WyJSZXNwb25zaXZlRGF0YWdyaWRUd28iLCJicmVha3BvaW50cyIsImRhdGFHcmlkV2lkZ2V0IiwiRFMiLCJmb3JjZUF1dG9GaWxsIiwia2VlcExhc3RCb29sZWFuIiwiUmVuZGVyQ2hldnJvbiIsInJlc3QiLCJzdHlsZSIsImNsYXNzIiwiZGF0YWdyaWRXaWRnZXRSZWYiLCJ1c2VSZWYiLCJkYXRhZ3JpZFJvd3NSZWYiLCJ0YWJsZUNvbnRlbnQiLCJzZXRUYWJsZUNvbnRlbnQiLCJ1c2VTdGF0ZSIsImNhblJlbmRlciIsInNldENhblJlbmRlciIsInRlbXBsYXRlQ29sdW1ucyIsInNldFRlbXBsYXRlQ29sdW1ucyIsInNjcmVlbk1vZGUiLCJzZXRTY3JlZW5Nb2RlIiwibWF4Q29sdW1ucyIsInNldE1heENvbHVtbnMiLCJ3aWRnZXRMb2FkZWQiLCJzZXRXaWRnZXRMb2FkZWQiLCJjb25maWciLCJjaGlsZExpc3QiLCJzdWJ0cmVlIiwic2NyZWVuU2l6ZUNoZWNrIiwiYnJlYWtwb2ludHNNYXAiLCJyZWR1Y2UiLCJtYXAiLCJicmVha3BvaW50IiwiZm9yIiwibW9iaWxlIiwidGFibGV0IiwiZGVza3RvcCIsIndpZHRoIiwid2luZG93IiwiaW5uZXJXaWR0aCIsInVuZGVmaW5lZCIsInZhbHVlIiwiY29sdW1ucyIsInNldEdyaWRDb2x1bW5zIiwiY29uc29sZSIsImluZm8iLCJjb2x1bW5BcnJheSIsInJlcGxhY2UiLCJzcGxpdCIsIm1heENvbHVtbkFycmF5Iiwic2xpY2UiLCJsZW5ndGgiLCJwdXNoIiwidW5zaGlmdCIsInNwbGljZSIsInNldEF0dHJpYnV0ZSIsImpvaW4iLCJ0b2dnbGVUckNvbGxhcHNlIiwiZXZlbnQiLCJjaGV2cm9uQnRuIiwibm90Q29sbGFwc2VkIiwiZG9jdW1lbnQiLCJxdWVyeVNlbGVjdG9yQWxsIiwiZm9yRWFjaCIsImNoZXZyb25Sb3ciLCJyb3dCdG4iLCJwYXJlbnRFbGVtZW50IiwicXVlcnlTZWxlY3RvciIsImNsYXNzTGlzdCIsInRvZ2dsZSIsInRhcmdldCIsImNsb3Nlc3QiLCJyZW5kZXJDaGV2cm9uIiwicm93Iiwic2VsZWN0VEgiLCJleHRyYVRIIiwiaW5zZXJ0QWRqYWNlbnRIVE1MIiwic2VsZWN0VEQiLCJib3JkZXJDbGFzcyIsImNsaWNrYWJsZUNsYXNzIiwiZXh0cmFURCIsInJlbmRlckNvbGxhcHNpYmxlRGl2IiwiY29sbGFwc2libGVEaXYiLCJtb3ZlQ29sdW1uc0luc2lkZUNvbGxhcHNpYmxlRGl2IiwiZW5kSW5kZXgiLCJUSHMiLCJzdGFydEluZGV4IiwiVEgiLCJhZGQiLCJURHMiLCJURCIsImluZGV4IiwiaGVhZGVycyIsImN1cnJlbnQiLCJjb2xsYXBzaWJsZSIsImNvbGxhcHNpYmxlQ29udGVudCIsImlubmVySFRNTCIsInJlbmRlckVsZW1lbnRzIiwiY2hldnJvbkJ0bnMiLCJhZGRFdmVudExpc3RlbmVyIiwicmVzZXRDb2xsYXBzaWJsZXMiLCJhbGxDb2xsYXBzaWJsZXMiLCJyZW1vdmUiLCJyZXNldEhpZGRlbkNvbHVtbnMiLCJoaWRkZW5Db2x1bW5zIiwiaGlkZGVuQ29sdW1uIiwicmVzZXRDaGV2cm9ucyIsInJvd3MiLCJvblNvcnQiLCJzZXRUaW1lb3V0IiwidXNlRWZmZWN0IiwiaGVhZGVyIiwib2JzZXJ2ZXIiLCJNdXRhdGlvbk9ic2VydmVyIiwiZGlzY29ubmVjdCIsIm9ic2VydmUiLCJzdGF0dXMiLCJnZXRBdHRyaWJ1dGUiLCJyZW1vdmVFdmVudExpc3RlbmVyIiwiX2pzeCIsImNsYXNzTmFtZSIsInJlZiIsImNoaWxkcmVuIl0sIm1hcHBpbmdzIjoiOzs7QUFHTyxTQUFTQSxxQkFBcUJBLENBQUM7RUFDbENDLFdBQVc7RUFDWEMsY0FBYztFQUNkQyxFQUFFO0VBQ0ZDLGFBQWE7RUFDYkMsZUFBZTtFQUNmQyxhQUFhO0VBQ2IsR0FBR0M7QUFDUCxDQUFDLEVBQUU7QUFDQyxFQUFBLE1BQU1DLEtBQUssR0FBR0QsSUFBSSxDQUFDRSxLQUFLLElBQUksRUFBRTtBQUM5QixFQUFBLE1BQU1DLGlCQUFpQixHQUFHQyxNQUFNLENBQUMsSUFBSSxDQUFDO0FBQ3RDLEVBQUEsTUFBTUMsZUFBZSxHQUFHRCxNQUFNLENBQUMsRUFBRSxDQUFDO0VBQ2xDLE1BQU0sQ0FBQ0UsWUFBWSxFQUFFQyxlQUFlLENBQUMsR0FBR0MsUUFBUSxDQUFDLElBQUksQ0FBQztFQUN0RCxNQUFNLENBQUNDLFNBQVMsRUFBRUMsWUFBWSxDQUFDLEdBQUdGLFFBQVEsQ0FBQyxLQUFLLENBQUM7RUFDakQsTUFBTSxDQUFDRyxlQUFlLEVBQUVDLGtCQUFrQixDQUFDLEdBQUdKLFFBQVEsQ0FBQyxJQUFJLENBQUM7RUFDNUQsTUFBTSxDQUFDSyxVQUFVLEVBQUVDLGFBQWEsQ0FBQyxHQUFHTixRQUFRLENBQUMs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
