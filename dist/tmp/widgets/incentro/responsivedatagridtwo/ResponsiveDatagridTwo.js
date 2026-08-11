define(['exports', 'react', 'react/jsx-runtime'], (function (exports, react, jsxRuntime) { 'use strict';

    const GRID_TEMPLATE_VAR = "--widgets-grid-template-columns";
    const GRID_TEMPLATE_LEGACY = "grid-template-columns";
    const readGridTemplateColumns = element => {
      if (!element) {
        return null;
      }
      const cssVar = element.style.getPropertyValue(GRID_TEMPLATE_VAR).trim();
      if (cssVar) {
        return {
          property: GRID_TEMPLATE_VAR,
          value: cssVar
        };
      }
      const legacy = element.style.gridTemplateColumns?.trim();
      if (legacy) {
        return {
          property: GRID_TEMPLATE_LEGACY,
          value: legacy
        };
      }
      const styleAttr = element.getAttribute("style") || "";
      const cssVarMatch = styleAttr.match(/--widgets-grid-template-columns:\s*([^;]+)/);
      if (cssVarMatch) {
        return {
          property: GRID_TEMPLATE_VAR,
          value: cssVarMatch[1].trim()
        };
      }
      const legacyMatch = styleAttr.match(/(?:^|;)\s*grid-template-columns:\s*([^;]+)/);
      if (legacyMatch) {
        return {
          property: GRID_TEMPLATE_LEGACY,
          value: legacyMatch[1].trim()
        };
      }
      return null;
    };
    const writeGridTemplateColumns = (element, property, value) => {
      if (!element || !property || !value) {
        return;
      }
      const normalized = value.replace(/;$/, "").trim();
      if (property === GRID_TEMPLATE_VAR) {
        element.style.setProperty(GRID_TEMPLATE_VAR, normalized);
        // Avoid leftover legacy writes from older widget versions fighting subgrid layout
        element.style.removeProperty(GRID_TEMPLATE_LEGACY);
        return;
      }
      element.style.setProperty(GRID_TEMPLATE_LEGACY, normalized);
    };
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
      const datagridWidgetRef = react.useRef(null);
      const datagridRowsRef = react.useRef([]);
      const [tableContent, setTableContent] = react.useState(null);
      const [canRender, setCanRender] = react.useState(false);
      const [templateColumns, setTemplateColumns] = react.useState(null);
      const [screenMode, setScreenMode] = react.useState(null);
      const [maxColumns, setMaxColumns] = react.useState(100);
      const [widgetLoaded, setWidgetLoaded] = react.useState(false);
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
        if (!templateColumns?.value) {
          return;
        }
        const columnArray = templateColumns.value.split(/ (?![^()]*\))/);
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
        writeGridTemplateColumns(tableContent, templateColumns.property, maxColumnArray.join(" "));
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
      react.useEffect(() => {
        if (canRender && screenMode && datagridRowsRef.current.length) {
          const headers = [...datagridRowsRef.current[0].querySelectorAll(".th")];

          // For desktop leave / restore default. For other situations update to mobile / tablet columns
          if (screenMode === "large-desktop") {
            if (tableContent && templateColumns) {
              writeGridTemplateColumns(tableContent, templateColumns.property, templateColumns.value);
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
      react.useEffect(() => {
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
      react.useEffect(() => {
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
      react.useEffect(() => {
        if (tableContent) {
          setTemplateColumns(readGridTemplateColumns(tableContent));
          screenSizeCheck();
          setCanRender(true);
        }
      }, [tableContent]);
      react.useEffect(() => {
        if (canRender) {
          screenSizeCheck();
          window.addEventListener("resize", screenSizeCheck);
          setWidgetLoaded(true);
          return () => window.removeEventListener("resize", screenSizeCheck);
        }
      }, [canRender]);
      return /*#__PURE__*/jsxRuntime.jsx("div", {
        className: `responsive-datagrid ${style}`,
        ref: datagridWidgetRef,
        children: dataGridWidget
      });
    }

    exports.ResponsiveDatagridTwo = ResponsiveDatagridTwo;

}));
//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiUmVzcG9uc2l2ZURhdGFncmlkVHdvLmpzIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi9zcmMvUmVzcG9uc2l2ZURhdGFncmlkVHdvLmpzeCJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgXCIuL3VpL1Jlc3BvbnNpdmVEYXRhZ3JpZFR3by5jc3NcIjtcbmltcG9ydCB7IHVzZUVmZmVjdCwgdXNlUmVmLCB1c2VTdGF0ZSB9IGZyb20gXCJyZWFjdFwiO1xuXG5jb25zdCBHUklEX1RFTVBMQVRFX1ZBUiA9IFwiLS13aWRnZXRzLWdyaWQtdGVtcGxhdGUtY29sdW1uc1wiO1xuY29uc3QgR1JJRF9URU1QTEFURV9MRUdBQ1kgPSBcImdyaWQtdGVtcGxhdGUtY29sdW1uc1wiO1xuXG5jb25zdCByZWFkR3JpZFRlbXBsYXRlQ29sdW1ucyA9IGVsZW1lbnQgPT4ge1xuICAgIGlmICghZWxlbWVudCkge1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG5cbiAgICBjb25zdCBjc3NWYXIgPSBlbGVtZW50LnN0eWxlLmdldFByb3BlcnR5VmFsdWUoR1JJRF9URU1QTEFURV9WQVIpLnRyaW0oKTtcbiAgICBpZiAoY3NzVmFyKSB7XG4gICAgICAgIHJldHVybiB7IHByb3BlcnR5OiBHUklEX1RFTVBMQVRFX1ZBUiwgdmFsdWU6IGNzc1ZhciB9O1xuICAgIH1cblxuICAgIGNvbnN0IGxlZ2FjeSA9IGVsZW1lbnQuc3R5bGUuZ3JpZFRlbXBsYXRlQ29sdW1ucz8udHJpbSgpO1xuICAgIGlmIChsZWdhY3kpIHtcbiAgICAgICAgcmV0dXJuIHsgcHJvcGVydHk6IEdSSURfVEVNUExBVEVfTEVHQUNZLCB2YWx1ZTogbGVnYWN5IH07XG4gICAgfVxuXG4gICAgY29uc3Qgc3R5bGVBdHRyID0gZWxlbWVudC5nZXRBdHRyaWJ1dGUoXCJzdHlsZVwiKSB8fCBcIlwiO1xuICAgIGNvbnN0IGNzc1Zhck1hdGNoID0gc3R5bGVBdHRyLm1hdGNoKC8tLXdpZGdldHMtZ3JpZC10ZW1wbGF0ZS1jb2x1bW5zOlxccyooW147XSspLyk7XG4gICAgaWYgKGNzc1Zhck1hdGNoKSB7XG4gICAgICAgIHJldHVybiB7IHByb3BlcnR5OiBHUklEX1RFTVBMQVRFX1ZBUiwgdmFsdWU6IGNzc1Zhck1hdGNoWzFdLnRyaW0oKSB9O1xuICAgIH1cblxuICAgIGNvbnN0IGxlZ2FjeU1hdGNoID0gc3R5bGVBdHRyLm1hdGNoKC8oPzpefDspXFxzKmdyaWQtdGVtcGxhdGUtY29sdW1uczpcXHMqKFteO10rKS8pO1xuICAgIGlmIChsZWdhY3lNYXRjaCkge1xuICAgICAgICByZXR1cm4geyBwcm9wZXJ0eTogR1JJRF9URU1QTEFURV9MRUdBQ1ksIHZhbHVlOiBsZWdhY3lNYXRjaFsxXS50cmltKCkgfTtcbiAgICB9XG5cbiAgICByZXR1cm4gbnVsbDtcbn07XG5cbmNvbnN0IHdyaXRlR3JpZFRlbXBsYXRlQ29sdW1ucyA9IChlbGVtZW50LCBwcm9wZXJ0eSwgdmFsdWUpID0+IHtcbiAgICBpZiAoIWVsZW1lbnQgfHwgIXByb3BlcnR5IHx8ICF2YWx1ZSkge1xuICAgICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgbm9ybWFsaXplZCA9IHZhbHVlLnJlcGxhY2UoLzskLywgXCJcIikudHJpbSgpO1xuXG4gICAgaWYgKHByb3BlcnR5ID09PSBHUklEX1RFTVBMQVRFX1ZBUikge1xuICAgICAgICBlbGVtZW50LnN0eWxlLnNldFByb3BlcnR5KEdSSURfVEVNUExBVEVfVkFSLCBub3JtYWxpemVkKTtcbiAgICAgICAgLy8gQXZvaWQgbGVmdG92ZXIgbGVnYWN5IHdyaXRlcyBmcm9tIG9sZGVyIHdpZGdldCB2ZXJzaW9ucyBmaWdodGluZyBzdWJncmlkIGxheW91dFxuICAgICAgICBlbGVtZW50LnN0eWxlLnJlbW92ZVByb3BlcnR5KEdSSURfVEVNUExBVEVfTEVHQUNZKTtcbiAgICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGVsZW1lbnQuc3R5bGUuc2V0UHJvcGVydHkoR1JJRF9URU1QTEFURV9MRUdBQ1ksIG5vcm1hbGl6ZWQpO1xufTtcblxuZXhwb3J0IGZ1bmN0aW9uIFJlc3BvbnNpdmVEYXRhZ3JpZFR3byh7XG4gICAgYnJlYWtwb2ludHMsXG4gICAgZGF0YUdyaWRXaWRnZXQsXG4gICAgRFMsXG4gICAgZm9yY2VBdXRvRmlsbCxcbiAgICBrZWVwTGFzdEJvb2xlYW4sXG4gICAgUmVuZGVyQ2hldnJvbixcbiAgICAuLi5yZXN0XG59KSB7XG4gICAgY29uc3Qgc3R5bGUgPSByZXN0LmNsYXNzIHx8IFwiXCI7XG4gICAgY29uc3QgZGF0YWdyaWRXaWRnZXRSZWYgPSB1c2VSZWYobnVsbCk7XG4gICAgY29uc3QgZGF0YWdyaWRSb3dzUmVmID0gdXNlUmVmKFtdKTtcbiAgICBjb25zdCBbdGFibGVDb250ZW50LCBzZXRUYWJsZUNvbnRlbnRdID0gdXNlU3RhdGUobnVsbCk7XG4gICAgY29uc3QgW2NhblJlbmRlciwgc2V0Q2FuUmVuZGVyXSA9IHVzZVN0YXRlKGZhbHNlKTtcbiAgICBjb25zdCBbdGVtcGxhdGVDb2x1bW5zLCBzZXRUZW1wbGF0ZUNvbHVtbnNdID0gdXNlU3RhdGUobnVsbCk7XG4gICAgY29uc3QgW3NjcmVlbk1vZGUsIHNldFNjcmVlbk1vZGVdID0gdXNlU3RhdGUobnVsbCk7XG4gICAgY29uc3QgW21heENvbHVtbnMsIHNldE1heENvbHVtbnNdID0gdXNlU3RhdGUoMTAwKTtcbiAgICBjb25zdCBbd2lkZ2V0TG9hZGVkLCBzZXRXaWRnZXRMb2FkZWRdID0gdXNlU3RhdGUoZmFsc2UpO1xuICAgIGNvbnN0IGNvbmZpZyA9IHtcbiAgICAgICAgLy8gYXR0cmlidXRlczogdHJ1ZSxcbiAgICAgICAgLy8gYXR0cmlidXRlT2xkVmFsdWU6IHRydWUsXG4gICAgICAgIGNoaWxkTGlzdDogdHJ1ZSwgLy8gVGhpcyBpcyBhIG11c3QgaGF2ZSBmb3IgdGhlIG9ic2VydmVyIHdpdGggc3VidHJlZVxuICAgICAgICBzdWJ0cmVlOiB0cnVlIC8vIFNldCB0byB0cnVlIGlmIGNoYW5nZXMgbXVzdCBhbHNvIGJlIG9ic2VydmVkIGluIGRlc2NlbmRhbnRzLlxuICAgIH07XG5cbiAgICBjb25zdCBzY3JlZW5TaXplQ2hlY2sgPSAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGJyZWFrcG9pbnRzTWFwID0gYnJlYWtwb2ludHMucmVkdWNlKChtYXAsIGJyZWFrcG9pbnQpID0+IHtcbiAgICAgICAgICAgIG1hcFticmVha3BvaW50LmZvcl0gPSBicmVha3BvaW50O1xuICAgICAgICAgICAgcmV0dXJuIG1hcDtcbiAgICAgICAgfSwge30pO1xuICAgICAgICBjb25zdCB7IG1vYmlsZSwgdGFibGV0LCBkZXNrdG9wIH0gPSBicmVha3BvaW50c01hcDtcbiAgICAgICAgY29uc3Qgd2lkdGggPSB3aW5kb3cuaW5uZXJXaWR0aDtcblxuICAgICAgICBpZiAobW9iaWxlICE9PSB1bmRlZmluZWQgJiYgd2lkdGggPD0gbW9iaWxlLnZhbHVlKSB7XG4gICAgICAgICAgICBzZXRTY3JlZW5Nb2RlKFwibW9iaWxlXCIpO1xuICAgICAgICAgICAgc2V0TWF4Q29sdW1ucyhtb2JpbGUuY29sdW1ucyk7XG4gICAgICAgIH0gZWxzZSBpZiAodGFibGV0ICE9PSB1bmRlZmluZWQgJiYgd2lkdGggPD0gdGFibGV0LnZhbHVlKSB7XG4gICAgICAgICAgICBzZXRTY3JlZW5Nb2RlKFwidGFibGV0XCIpO1xuICAgICAgICAgICAgc2V0TWF4Q29sdW1ucyh0YWJsZXQuY29sdW1ucyk7XG4gICAgICAgIH0gZWxzZSBpZiAoZGVza3RvcCAhPT0gdW5kZWZpbmVkICYmIHdpZHRoIDw9IGRlc2t0b3AudmFsdWUpIHtcbiAgICAgICAgICAgIHNldFNjcmVlbk1vZGUoXCJkZXNrdG9wXCIpO1xuICAgICAgICAgICAgc2V0TWF4Q29sdW1ucyhkZXNrdG9wLmNvbHVtbnMpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgc2V0U2NyZWVuTW9kZShcImxhcmdlLWRlc2t0b3BcIik7XG4gICAgICAgICAgICBzZXRNYXhDb2x1bW5zKDEwMCk7XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBzZXRHcmlkQ29sdW1ucyA9ICgpID0+IHtcbiAgICAgICAgaWYgKCF0ZW1wbGF0ZUNvbHVtbnM/LnZhbHVlKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBjb2x1bW5BcnJheSA9IHRlbXBsYXRlQ29sdW1ucy52YWx1ZS5zcGxpdCgvICg/IVteKCldKlxcKSkvKTtcbiAgICAgICAgY29uc3QgbWF4Q29sdW1uQXJyYXkgPSBjb2x1bW5BcnJheS5zbGljZShcbiAgICAgICAgICAgIDAsXG4gICAgICAgICAgICBjb2x1bW5BcnJheS5sZW5ndGggLSAoY29sdW1uQXJyYXkubGVuZ3RoIC0gbWF4Q29sdW1ucykgKyAoa2VlcExhc3RCb29sZWFuID8gLTEgOiAwKVxuICAgICAgICApO1xuXG4gICAgICAgIGlmIChrZWVwTGFzdEJvb2xlYW4pIHtcbiAgICAgICAgICAgIG1heENvbHVtbkFycmF5LnB1c2goXCJmaXQtY29udGVudCgxMDAlKVwiKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChSZW5kZXJDaGV2cm9uID09PSBcInJpZ2h0XCIpIHtcbiAgICAgICAgICAgIG1heENvbHVtbkFycmF5LnB1c2goXCJmaXQtY29udGVudCgxMDAlKVwiKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIG1heENvbHVtbkFycmF5LnVuc2hpZnQoXCJmaXQtY29udGVudCgxMDAlKVwiKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChmb3JjZUF1dG9GaWxsKSB7XG4gICAgICAgICAgICBtYXhDb2x1bW5BcnJheS5zcGxpY2UoMiwgMSwgXCIxZnJcIik7XG4gICAgICAgIH1cblxuICAgICAgICB3cml0ZUdyaWRUZW1wbGF0ZUNvbHVtbnModGFibGVDb250ZW50LCB0ZW1wbGF0ZUNvbHVtbnMucHJvcGVydHksIG1heENvbHVtbkFycmF5LmpvaW4oXCIgXCIpKTtcbiAgICB9XG5cbiAgICBjb25zdCB0b2dnbGVUckNvbGxhcHNlID0gKGV2ZW50LCBjaGV2cm9uQnRuKSA9PiB7XG4gICAgICAgIGNvbnN0IG5vdENvbGxhcHNlZCA9IFtcbiAgICAgICAgICAgIC4uLmRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoXCIudHItcmVzcC1jb2xsYXBzaWJsZTpub3QoLnRyLXJlc3AtY29sbGFwc2libGUtLWNvbGxhcHNlZClcIilcbiAgICAgICAgXTtcbiAgICAgICAgaWYgKG5vdENvbGxhcHNlZC5sZW5ndGgpIHtcbiAgICAgICAgICAgIG5vdENvbGxhcHNlZC5mb3JFYWNoKGNoZXZyb25Sb3cgPT4ge1xuICAgICAgICAgICAgICAgIGNvbnN0IHJvd0J0biA9IGNoZXZyb25Sb3cucGFyZW50RWxlbWVudC5xdWVyeVNlbGVjdG9yKFwiLmJ0bi10ZC1yZXNwLWNvbGxhcHNlXCIpO1xuICAgICAgICAgICAgICAgIGlmIChyb3dCdG4gIT09IGNoZXZyb25CdG4pIHtcbiAgICAgICAgICAgICAgICAgICAgY2hldnJvblJvdy5jbGFzc0xpc3QudG9nZ2xlKFwidHItcmVzcC1jb2xsYXBzaWJsZS0tY29sbGFwc2VkXCIpO1xuICAgICAgICAgICAgICAgICAgICBjaGV2cm9uUm93LnBhcmVudEVsZW1lbnRcbiAgICAgICAgICAgICAgICAgICAgICAgIC5xdWVyeVNlbGVjdG9yKFwiLmJ0bi10ZC1yZXNwLWNvbGxhcHNlXCIpXG4gICAgICAgICAgICAgICAgICAgICAgICAuY2xhc3NMaXN0LnRvZ2dsZShcImJ0bi10ZC1yZXNwLWNvbGxhcHNlLS1hY3RpdmVcIik7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSk7XG4gICAgICAgIH1cblxuICAgICAgICBjaGV2cm9uQnRuLmNsYXNzTGlzdC50b2dnbGUoXCJidG4tdGQtcmVzcC1jb2xsYXBzZS0tYWN0aXZlXCIpO1xuICAgICAgICBldmVudC50YXJnZXRcbiAgICAgICAgICAgIC5jbG9zZXN0KFwiLnRyXCIpXG4gICAgICAgICAgICAucXVlcnlTZWxlY3RvcihcIi50ci1yZXNwLWNvbGxhcHNpYmxlXCIpXG4gICAgICAgICAgICAuY2xhc3NMaXN0LnRvZ2dsZShcInRyLXJlc3AtY29sbGFwc2libGUtLWNvbGxhcHNlZFwiKTtcbiAgICB9XG5cbiAgICAvLyBDaGVjayB0aGUgY29sdW1uIHRvIGluc2VydCB0aGUgY2hldnJvblxuICAgIGNvbnN0IHJlbmRlckNoZXZyb24gPSAocm93KSA9PiB7XG4gICAgICAgIC8vIENoZWNrIGZpcnN0IFRIIGlmIHRoZXJlIGlzIG5vIGNoZXZyb24gcHJlc2VudFxuICAgICAgICBpZiAoIXJvdy5xdWVyeVNlbGVjdG9yKFwiLnRoLmNoZXZyb24tdGhcIikpIHtcbiAgICAgICAgICAgIGNvbnN0IHNlbGVjdFRIID1cbiAgICAgICAgICAgICAgICBSZW5kZXJDaGV2cm9uID09PSBcImxlZnRcIlxuICAgICAgICAgICAgICAgICAgICA/IHJvdy5xdWVyeVNlbGVjdG9yKFwiLnRoXCIpXG4gICAgICAgICAgICAgICAgICAgIDogcm93LnF1ZXJ5U2VsZWN0b3IoYC50aDpudGgtY2hpbGQoJHttYXhDb2x1bW5zICsgMX0pYCk7XG4gICAgICAgICAgICBjb25zdCBleHRyYVRIID0gYDxkaXYgY2xhc3M9XCJ0aCBjaGV2cm9uLXRoXCIgcm9sZT1cImNvbHVtbmhlYWRlclwiPjxkaXYgY2xhc3M9XCJjb2x1bW4tY29udGFpbmVyXCI+Jm5ic3A7PC9kaXY+PC9kaXY+YDtcbiAgICAgICAgICAgIGlmIChzZWxlY3RUSCAmJiBzZWxlY3RUSC5xdWVyeVNlbGVjdG9yKFwiLnRkLWN1c3RvbS1jb250ZW50XCIpICYmIFJlbmRlckNoZXZyb24gPT09IFwibGVmdFwiKSB7XG4gICAgICAgICAgICAgICAgc2VsZWN0VEguaW5zZXJ0QWRqYWNlbnRIVE1MKFwiYWZ0ZXJlbmRcIiwgZXh0cmFUSCk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKHNlbGVjdFRIKSB7XG4gICAgICAgICAgICAgICAgc2VsZWN0VEguaW5zZXJ0QWRqYWNlbnRIVE1MKFwiYmVmb3JlYmVnaW5cIiwgZXh0cmFUSCk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDaGVjayBmaXJzdCBURCBpZiB0aGVyZSBpcyBubyBjaGV2cm9uIHByZXNlbnRcbiAgICAgICAgaWYgKCFyb3cucXVlcnlTZWxlY3RvcihcIi50ZC5jaGV2cm9uLXRkXCIpKSB7XG4gICAgICAgICAgICBjb25zdCBzZWxlY3RURCA9XG4gICAgICAgICAgICAgICAgUmVuZGVyQ2hldnJvbiA9PT0gXCJsZWZ0XCJcbiAgICAgICAgICAgICAgICAgICAgPyByb3cucXVlcnlTZWxlY3RvcihcIi50ZFwiKVxuICAgICAgICAgICAgICAgICAgICA6IHJvdy5xdWVyeVNlbGVjdG9yKGAudGQ6bnRoLWNoaWxkKCR7bWF4Q29sdW1ucyArIDF9KWApO1xuICAgICAgICAgICAgY29uc3QgYm9yZGVyQ2xhc3MgPSByb3cucXVlcnlTZWxlY3RvcihcIi50ZC1ib3JkZXJzXCIpID8gXCJ0ZC1ib3JkZXJzIFwiIDogXCJcIjtcbiAgICAgICAgICAgIGNvbnN0IGNsaWNrYWJsZUNsYXNzID0gcm93LnF1ZXJ5U2VsZWN0b3IoXCIudGQuY2xpY2thYmxlXCIpID8gXCJjbGlja2FibGVcIiA6IFwiXCI7XG4gICAgICAgICAgICBjb25zdCBleHRyYVREID0gYDxkaXYgY2xhc3M9XCJ0ZCBjaGV2cm9uLXRkIGJ0bi10ZC1yZXNwLWNvbGxhcHNlICR7Ym9yZGVyQ2xhc3N9JHtjbGlja2FibGVDbGFzc31cIiByb2xlPVwiZ3JpZGNlbGxcIj48ZGl2IGNsYXNzPVwidGQtY3VzdG9tLWNvbnRlbnRcIj48c3ZnIGhlaWdodD1cIjE2XCIgd2lkdGg9XCIxNlwiIHZpZXdCb3g9XCIwIDAgMTYgMTZcIiB4bWxucz1cImh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnXCIgZmlsbD1cImN1cnJlbnRDb2xvclwiPjxwYXRoIGQ9XCJNOC4wMDAwNCAxMS4xMzY5QzguMjEwMzMgMTEuMTM2OSA4LjM4NzQxIDExLjA1MzkgOC41NDc4OSAxMC44OTM0TDEyLjQ5MzUgNi44NTM2OEMxMi42MjA4IDYuNzIwODcgMTIuNjg3MiA2LjU2NTkyIDEyLjY4NzIgNi4zNzc3N0MxMi42ODcyIDUuOTkwNCAxMi4zODI5IDUuNjg2MDQgMTIuMDA2NiA1LjY4NjA0QzExLjgyMzkgNS42ODYwNCAxMS42NDY5IDUuNzYzNTEgMTEuNTA4NSA1LjkwMTg2TDguMDA1NTcgOS41MDQzOUw0LjQ5MTU4IDUuOTAxODZDNC4zNTg3NiA1Ljc2OTA0IDQuMTg3MjIgNS42ODYwNCAzLjk5MzUzIDUuNjg2MDRDMy42MTcyMyA1LjY4NjA0IDMuMzEyODcgNS45OTA0IDMuMzEyODcgNi4zNzc3N0MzLjMxMjg3IDYuNTYwMzggMy4zODQ4MSA2LjcyMDg3IDMuNTEyMDggNi44NTM2OEw3LjQ1NzcyIDEwLjg5MzRDNy42MjM3NCAxMS4wNTk0IDcuNzk1MjkgMTEuMTM2OSA4LjAwMDA0IDExLjEzNjlaXCIvPjwvc3ZnPjwvZGl2PjwvZGl2PmA7XG4gICAgICAgICAgICBpZiAoc2VsZWN0VEQgJiYgc2VsZWN0VEQucXVlcnlTZWxlY3RvcihcIi50ZC1jdXN0b20tY29udGVudFwiKSAmJiBSZW5kZXJDaGV2cm9uID09PSBcImxlZnRcIikge1xuICAgICAgICAgICAgICAgIHNlbGVjdFRELmluc2VydEFkamFjZW50SFRNTChcImFmdGVyZW5kXCIsIGV4dHJhVEQpO1xuICAgICAgICAgICAgfSBlbHNlIGlmIChzZWxlY3RURCkge1xuICAgICAgICAgICAgICAgIHNlbGVjdFRELmluc2VydEFkamFjZW50SFRNTChcImJlZm9yZWJlZ2luXCIsIGV4dHJhVEQpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgcmVuZGVyQ29sbGFwc2libGVEaXYgPSAocm93KSA9PiB7XG4gICAgICAgIGNvbnN0IGNvbGxhcHNpYmxlRGl2ID0gYDxkaXYgY2xhc3M9XCJ0ci1yZXNwLWNvbGxhcHNpYmxlIHRyLXJlc3AtY29sbGFwc2libGUtLWNvbGxhcHNlZFwiPjwvZGl2PmA7XG4gICAgICAgIGlmICghcm93LnF1ZXJ5U2VsZWN0b3IoXCIudHItcmVzcC1jb2xsYXBzaWJsZVwiKSkge1xuICAgICAgICAgICAgcm93Lmluc2VydEFkamFjZW50SFRNTChcImJlZm9yZWVuZFwiLCBjb2xsYXBzaWJsZURpdik7XG4gICAgICAgIH1cbiAgICB9O1xuXG4gICAgY29uc3QgbW92ZUNvbHVtbnNJbnNpZGVDb2xsYXBzaWJsZURpdiA9IChyb3cpID0+IHtcbiAgICAgICAgY29uc3QgZW5kSW5kZXggPSBrZWVwTGFzdEJvb2xlYW4gPyAtMSA6IDA7XG4gICAgICAgIGNvbnN0IFRIcyA9IFsuLi5yb3cucXVlcnlTZWxlY3RvckFsbChcIi50aFwiKV07XG5cbiAgICAgICAgaWYgKFRIcy5sZW5ndGgpIHtcbiAgICAgICAgICAgIGNvbnN0IHN0YXJ0SW5kZXggPSBUSHMubGVuZ3RoIC0gKFRIcy5sZW5ndGggLSBtYXhDb2x1bW5zKSArIChrZWVwTGFzdEJvb2xlYW4gPyAtMSA6IDApO1xuXG4gICAgICAgICAgICBpZiAoa2VlcExhc3RCb29sZWFuKSB7XG4gICAgICAgICAgICAgICAgVEhzLnNsaWNlKHN0YXJ0SW5kZXgsIGVuZEluZGV4KS5mb3JFYWNoKFRIID0+IHtcbiAgICAgICAgICAgICAgICAgICAgVEguY2xhc3NMaXN0LmFkZChcImhpZGRlblwiKTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgVEhzLnNsaWNlKHN0YXJ0SW5kZXgpLmZvckVhY2goVEggPT4ge1xuICAgICAgICAgICAgICAgICAgICBUSC5jbGFzc0xpc3QuYWRkKFwiaGlkZGVuXCIpO1xuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgVERzID0gWy4uLnJvdy5xdWVyeVNlbGVjdG9yQWxsKFwiLnRkXCIpXTtcbiAgICAgICAgaWYgKFREcy5sZW5ndGgpIHtcbiAgICAgICAgICAgIGNvbnN0IHN0YXJ0SW5kZXggPSBURHMubGVuZ3RoIC0gKFREcy5sZW5ndGggLSBtYXhDb2x1bW5zKSArIChrZWVwTGFzdEJvb2xlYW4gPyAtMSA6IDApO1xuXG4gICAgICAgICAgICBpZiAoa2VlcExhc3RCb29sZWFuKSB7XG4gICAgICAgICAgICAgICAgVERzLnNsaWNlKHN0YXJ0SW5kZXgsIGVuZEluZGV4KS5mb3JFYWNoKChURCwgaW5kZXgpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgVEQuY2xhc3NMaXN0LmFkZChcImhpZGRlblwiKTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgaGVhZGVycyA9IFtcbiAgICAgICAgICAgICAgICAgICAgICAgIC4uLmRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQucXVlcnlTZWxlY3RvckFsbChcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAnLndpZGdldC1kYXRhZ3JpZCAudHJbcm9sZT1cInJvd1wiXTpmaXJzdC1jaGlsZCAudGguaGlkZGVuJ1xuICAgICAgICAgICAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgICAgICAgICBdO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBjb2xsYXBzaWJsZSA9IHJvdy5xdWVyeVNlbGVjdG9yKFwiLnRyLXJlc3AtY29sbGFwc2libGVcIik7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGNvbGxhcHNpYmxlQ29udGVudCA9IGA8ZGl2IGNsYXNzPVwidHItcmVzcC1jb2xsYXBzaWJsZV9faXRlbVwiPlxuICAgICAgICAgICAgICAgICAgICAgICAgPHAgY2xhc3M9XCJ0ZC10ZXh0IHRleHQtYm9sZCBub21hcmdpblwiPiR7aGVhZGVyc1tpbmRleF0/LnF1ZXJ5U2VsZWN0b3IoXCJzcGFuXCIpLmlubmVySFRNTH08L3A+XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0ZC10ZXh0XCI+JHtURC5xdWVyeVNlbGVjdG9yKFwic3BhblwiKT8uaW5uZXJIVE1MfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgICAgIDwvZGl2PmA7XG4gICAgICAgICAgICAgICAgICAgIGNvbGxhcHNpYmxlLmluc2VydEFkamFjZW50SFRNTChcImJlZm9yZWVuZFwiLCBjb2xsYXBzaWJsZUNvbnRlbnQpO1xuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBURHMuc2xpY2Uoc3RhcnRJbmRleCkuZm9yRWFjaCgoVEQsIGluZGV4KSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIFRELmNsYXNzTGlzdC5hZGQoXCJoaWRkZW5cIik7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGhlYWRlcnMgPSBbXG4gICAgICAgICAgICAgICAgICAgICAgICAuLi5kYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LnF1ZXJ5U2VsZWN0b3JBbGwoXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgJy53aWRnZXQtZGF0YWdyaWQgLnRyW3JvbGU9XCJyb3dcIl06Zmlyc3QtY2hpbGQgLnRoLmhpZGRlbidcbiAgICAgICAgICAgICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgICAgICAgXTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgY29sbGFwc2libGUgPSByb3cucXVlcnlTZWxlY3RvcihcIi50ci1yZXNwLWNvbGxhcHNpYmxlXCIpO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBjb2xsYXBzaWJsZUNvbnRlbnQgPSBgPGRpdiBjbGFzcz1cInRyLXJlc3AtY29sbGFwc2libGVfX2l0ZW1cIj5cbiAgICAgICAgICAgICAgICAgICAgPHAgY2xhc3M9XCJ0ZC10ZXh0IHRleHQtYm9sZCBub21hcmdpblwiPiR7aGVhZGVyc1tpbmRleF0/LnF1ZXJ5U2VsZWN0b3IoXCJzcGFuXCIpLmlubmVySFRNTH08L3A+XG4gICAgICAgICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRkLXRleHRcIj4ke1RELnF1ZXJ5U2VsZWN0b3IoXCJzcGFuXCIpPy5pbm5lckhUTUx9PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICA8L2Rpdj5gO1xuICAgICAgICAgICAgICAgICAgICBjb2xsYXBzaWJsZS5pbnNlcnRBZGphY2VudEhUTUwoXCJiZWZvcmVlbmRcIiwgY29sbGFwc2libGVDb250ZW50KTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHJlbmRlckVsZW1lbnRzID0gKCkgPT4ge1xuICAgICAgICAvLyBQcm9jZXNzIGVhY2ggcm93XG4gICAgICAgIGRhdGFncmlkUm93c1JlZi5jdXJyZW50LmZvckVhY2gocm93ID0+IHtcbiAgICAgICAgICAgIHJlbmRlckNvbGxhcHNpYmxlRGl2KHJvdyk7XG4gICAgICAgICAgICBtb3ZlQ29sdW1uc0luc2lkZUNvbGxhcHNpYmxlRGl2KHJvdyk7XG4gICAgICAgICAgICByZW5kZXJDaGV2cm9uKHJvdyk7XG4gICAgICAgIH0pO1xuXG4gICAgICAgIGNvbnN0IGNoZXZyb25CdG5zID0gWy4uLmRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQucXVlcnlTZWxlY3RvckFsbChcIi5idG4tdGQtcmVzcC1jb2xsYXBzZVwiKV07XG4gICAgICAgIGNoZXZyb25CdG5zLmZvckVhY2goY2hldnJvbkJ0biA9PlxuICAgICAgICAgICAgY2hldnJvbkJ0bi5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgZXZlbnQgPT4gdG9nZ2xlVHJDb2xsYXBzZShldmVudCwgY2hldnJvbkJ0bikpXG4gICAgICAgICk7XG4gICAgfVxuXG4gICAgY29uc3QgcmVzZXRDb2xsYXBzaWJsZXMgPSAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGFsbENvbGxhcHNpYmxlcyA9IFsuLi4oZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudD8ucXVlcnlTZWxlY3RvckFsbChcIi50ci1yZXNwLWNvbGxhcHNpYmxlXCIpIHx8IFtdKV07XG4gICAgICAgIGFsbENvbGxhcHNpYmxlcy5mb3JFYWNoKGNvbGxhcHNpYmxlID0+IGNvbGxhcHNpYmxlLnJlbW92ZSgpKTtcbiAgICB9XG5cbiAgICBjb25zdCByZXNldEhpZGRlbkNvbHVtbnMgPSAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGhpZGRlbkNvbHVtbnMgPSBbLi4uZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudD8ucXVlcnlTZWxlY3RvckFsbChcIi50aC5oaWRkZW4sIC50ZC5oaWRkZW5cIildO1xuICAgICAgICBoaWRkZW5Db2x1bW5zLmZvckVhY2goaGlkZGVuQ29sdW1uID0+IGhpZGRlbkNvbHVtbi5jbGFzc0xpc3QucmVtb3ZlKFwiaGlkZGVuXCIpKTtcbiAgICB9XG5cbiAgICBjb25zdCByZXNldENoZXZyb25zID0gKCkgPT4ge1xuICAgICAgICBjb25zdCByb3dzID0gWy4uLmRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQucXVlcnlTZWxlY3RvckFsbCgnLnRyW3JvbGU9XCJyb3dcIl0nKV07XG4gICAgICAgIHJvd3MuZm9yRWFjaChyb3cgPT4ge1xuICAgICAgICAgICAgcm93LnF1ZXJ5U2VsZWN0b3IoXCIudGguY2hldnJvbi10aFwiKT8ucmVtb3ZlKCk7XG4gICAgICAgICAgICByb3cucXVlcnlTZWxlY3RvcihcIi50ZC5jaGV2cm9uLXRkXCIpPy5yZW1vdmUoKTtcbiAgICAgICAgfSk7XG4gICAgfVxuXG4gICAgY29uc3Qgb25Tb3J0ID0gKCkgPT4ge1xuICAgICAgICBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICAgIHJlc2V0Q29sbGFwc2libGVzKCk7XG4gICAgICAgICAgICByZXNldEhpZGRlbkNvbHVtbnMoKTtcbiAgICAgICAgICAgIHJlc2V0Q2hldnJvbnMoKTtcbiAgICAgICAgICAgIHJlbmRlckVsZW1lbnRzKCk7XG4gICAgICAgIH0sIDEwMCk7XG4gICAgfVxuXG4gICAgdXNlRWZmZWN0KCgpID0+IHtcbiAgICAgICAgaWYgKGNhblJlbmRlciAmJiBzY3JlZW5Nb2RlICYmIGRhdGFncmlkUm93c1JlZi5jdXJyZW50Lmxlbmd0aCkge1xuICAgICAgICAgICAgY29uc3QgaGVhZGVycyA9IFsuLi5kYXRhZ3JpZFJvd3NSZWYuY3VycmVudFswXS5xdWVyeVNlbGVjdG9yQWxsKFwiLnRoXCIpXTtcblxuICAgICAgICAgICAgLy8gRm9yIGRlc2t0b3AgbGVhdmUgLyByZXN0b3JlIGRlZmF1bHQuIEZvciBvdGhlciBzaXR1YXRpb25zIHVwZGF0ZSB0byBtb2JpbGUgLyB0YWJsZXQgY29sdW1uc1xuICAgICAgICAgICAgaWYgKHNjcmVlbk1vZGUgPT09IFwibGFyZ2UtZGVza3RvcFwiKSB7XG4gICAgICAgICAgICAgICAgaWYgKHRhYmxlQ29udGVudCAmJiB0ZW1wbGF0ZUNvbHVtbnMpIHtcbiAgICAgICAgICAgICAgICAgICAgd3JpdGVHcmlkVGVtcGxhdGVDb2x1bW5zKHRhYmxlQ29udGVudCwgdGVtcGxhdGVDb2x1bW5zLnByb3BlcnR5LCB0ZW1wbGF0ZUNvbHVtbnMudmFsdWUpO1xuICAgICAgICAgICAgICAgICAgICByZXNldENvbGxhcHNpYmxlcygpO1xuICAgICAgICAgICAgICAgICAgICByZXNldEhpZGRlbkNvbHVtbnMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRDaGV2cm9ucygpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgaWYgKHRhYmxlQ29udGVudCkge1xuICAgICAgICAgICAgICAgICAgICBzZXRHcmlkQ29sdW1ucygpO1xuICAgICAgICAgICAgICAgICAgICByZXNldENvbGxhcHNpYmxlcygpO1xuICAgICAgICAgICAgICAgICAgICByZXNldEhpZGRlbkNvbHVtbnMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRDaGV2cm9ucygpO1xuICAgICAgICAgICAgICAgICAgICByZW5kZXJFbGVtZW50cygpO1xuICAgICAgICAgICAgICAgICAgICBoZWFkZXJzLmZvckVhY2goaGVhZGVyID0+IGhlYWRlci5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgb25Tb3J0KSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gRGV0ZWN0IGEgY2hhbmdlIGluIERhdGEgZ3JpZCAyIGFmdGVyIHRoZSBpbml0aWFsIHJlbmRlcmluZyBvZiBldmVyeXRoaW5nXG4gICAgICAgIGNvbnN0IG9ic2VydmVyID0gbmV3IE11dGF0aW9uT2JzZXJ2ZXIoKCkgPT4ge1xuICAgICAgICAgICAgb2JzZXJ2ZXIuZGlzY29ubmVjdCgpO1xuICAgICAgICAgICAgaWYgKGRhdGFncmlkUm93c1JlZi5jdXJyZW50ICE9PSBkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LnF1ZXJ5U2VsZWN0b3JBbGwoXCIudHJbcm9sZT1yb3ddXCIpKSB7XG4gICAgICAgICAgICAgICAgZGF0YWdyaWRSb3dzUmVmLmN1cnJlbnQgPSBbLi4uZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudC5xdWVyeVNlbGVjdG9yQWxsKFwiLnRyW3JvbGU9cm93XVwiKV07XG4gICAgICAgICAgICAgICAgaWYgKHNjcmVlbk1vZGUgIT09IFwibGFyZ2UtZGVza3RvcFwiKSB7XG4gICAgICAgICAgICAgICAgICAgIHJlc2V0Q29sbGFwc2libGVzKCk7XG4gICAgICAgICAgICAgICAgICAgIHJlc2V0SGlkZGVuQ29sdW1ucygpO1xuICAgICAgICAgICAgICAgICAgICByZXNldENoZXZyb25zKCk7XG4gICAgICAgICAgICAgICAgICAgIHJlbmRlckVsZW1lbnRzKCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBvYnNlcnZlci5vYnNlcnZlKGRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQsIGNvbmZpZyk7XG4gICAgICAgIH0pO1xuXG4gICAgICAgIGlmIChkYXRhZ3JpZFdpZGdldFJlZiAmJiBkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50KSB7XG4gICAgICAgICAgICBvYnNlcnZlci5vYnNlcnZlKGRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQsIGNvbmZpZyk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gKCkgPT4gb2JzZXJ2ZXIuZGlzY29ubmVjdCgpO1xuICAgIH0pO1xuXG4gICAgdXNlRWZmZWN0KCgpID0+IHtcbiAgICAgICAgaWYgKERTICYmIERTLnN0YXR1cyA9PT0gXCJhdmFpbGFibGVcIiAmJiB3aWRnZXRMb2FkZWQgPT09IHRydWUpIHtcbiAgICAgICAgICAgIGlmIChkYXRhZ3JpZFJvd3NSZWYuY3VycmVudCAhPT0gZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudC5xdWVyeVNlbGVjdG9yQWxsKFwiLnRyW3JvbGU9cm93XVwiKSkge1xuICAgICAgICAgICAgICAgIGRhdGFncmlkUm93c1JlZi5jdXJyZW50ID0gWy4uLmRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQucXVlcnlTZWxlY3RvckFsbChcIi50cltyb2xlPXJvd11cIildO1xuICAgICAgICAgICAgICAgIHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgICAgICAgICAgICBpZiAoc2NyZWVuTW9kZSAhPT0gXCJsYXJnZS1kZXNrdG9wXCIpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHJlc2V0Q29sbGFwc2libGVzKCk7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXNldEhpZGRlbkNvbHVtbnMoKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIHJlc2V0Q2hldnJvbnMoKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIHJlbmRlckVsZW1lbnRzKCk7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9LCAyMDApO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfSk7XG5cbiAgICB1c2VFZmZlY3QoKCkgPT4ge1xuICAgICAgICBjb25zdCBvYnNlcnZlciA9IG5ldyBNdXRhdGlvbk9ic2VydmVyKCgpID0+IHtcbiAgICAgICAgICAgIG9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICAgICAgICAgIGlmIChkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50KSB7XG4gICAgICAgICAgICAgICAgc2V0VGFibGVDb250ZW50KFxuICAgICAgICAgICAgICAgICAgICBkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LnF1ZXJ5U2VsZWN0b3IoXCIud2lkZ2V0LWRhdGFncmlkIC53aWRnZXQtZGF0YWdyaWQtZ3JpZC50YWJsZVwiKVxuICAgICAgICAgICAgICAgICk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBvYnNlcnZlci5vYnNlcnZlKGRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQsIGNvbmZpZyk7XG4gICAgICAgIH0pO1xuXG4gICAgICAgIGlmIChkYXRhZ3JpZFdpZGdldFJlZiAmJiBkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50KSB7XG4gICAgICAgICAgICBvYnNlcnZlci5vYnNlcnZlKGRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQsIGNvbmZpZyk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gKCkgPT4gb2JzZXJ2ZXIuZGlzY29ubmVjdCgpO1xuICAgIH0sIFtdKTtcblxuICAgIHVzZUVmZmVjdCgoKSA9PiB7XG4gICAgICAgIGlmICh0YWJsZUNvbnRlbnQpIHtcbiAgICAgICAgICAgIHNldFRlbXBsYXRlQ29sdW1ucyhyZWFkR3JpZFRlbXBsYXRlQ29sdW1ucyh0YWJsZUNvbnRlbnQpKTtcbiAgICAgICAgICAgIHNjcmVlblNpemVDaGVjaygpO1xuICAgICAgICAgICAgc2V0Q2FuUmVuZGVyKHRydWUpO1xuICAgICAgICB9XG4gICAgfSwgW3RhYmxlQ29udGVudF0pO1xuXG4gICAgdXNlRWZmZWN0KCgpID0+IHtcbiAgICAgICAgaWYgKGNhblJlbmRlcikge1xuICAgICAgICAgICAgc2NyZWVuU2l6ZUNoZWNrKCk7XG4gICAgICAgICAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcihcInJlc2l6ZVwiLCBzY3JlZW5TaXplQ2hlY2spO1xuICAgICAgICAgICAgc2V0V2lkZ2V0TG9hZGVkKHRydWUpO1xuICAgICAgICAgICAgcmV0dXJuICgpID0+IHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKFwicmVzaXplXCIsIHNjcmVlblNpemVDaGVjayk7XG4gICAgICAgIH1cbiAgICB9LCBbY2FuUmVuZGVyXSk7XG5cbiAgICByZXR1cm4gKFxuICAgICAgICA8ZGl2IGNsYXNzTmFtZT17YHJlc3BvbnNpdmUtZGF0YWdyaWQgJHtzdHlsZX1gfSByZWY9e2RhdGFncmlkV2lkZ2V0UmVmfT5cbiAgICAgICAgICAgIHtkYXRhR3JpZFdpZGdldH1cbiAgICAgICAgPC9kaXY+XG4gICAgKTtcbn1cbiJdLCJuYW1lcyI6WyJHUklEX1RFTVBMQVRFX1ZBUiIsIkdSSURfVEVNUExBVEVfTEVHQUNZIiwicmVhZEdyaWRUZW1wbGF0ZUNvbHVtbnMiLCJlbGVtZW50IiwiY3NzVmFyIiwic3R5bGUiLCJnZXRQcm9wZXJ0eVZhbHVlIiwidHJpbSIsInByb3BlcnR5IiwidmFsdWUiLCJsZWdhY3kiLCJncmlkVGVtcGxhdGVDb2x1bW5zIiwic3R5bGVBdHRyIiwiZ2V0QXR0cmlidXRlIiwiY3NzVmFyTWF0Y2giLCJtYXRjaCIsImxlZ2FjeU1hdGNoIiwid3JpdGVHcmlkVGVtcGxhdGVDb2x1bW5zIiwibm9ybWFsaXplZCIsInJlcGxhY2UiLCJzZXRQcm9wZXJ0eSIsInJlbW92ZVByb3BlcnR5IiwiUmVzcG9uc2l2ZURhdGFncmlkVHdvIiwiYnJlYWtwb2ludHMiLCJkYXRhR3JpZFdpZGdldCIsIkRTIiwiZm9yY2VBdXRvRmlsbCIsImtlZXBMYXN0Qm9vbGVhbiIsIlJlbmRlckNoZXZyb24iLCJyZXN0IiwiY2xhc3MiLCJkYXRhZ3JpZFdpZGdldFJlZiIsInVzZVJlZiIsImRhdGFncmlkUm93c1JlZiIsInRhYmxlQ29udGVudCIsInNldFRhYmxlQ29udGVudCIsInVzZVN0YXRlIiwiY2FuUmVuZGVyIiwic2V0Q2FuUmVuZGVyIiwidGVtcGxhdGVDb2x1bW5zIiwic2V0VGVtcGxhdGVDb2x1bW5zIiwic2NyZWVuTW9kZSIsInNldFNjcmVlbk1vZGUiLCJtYXhDb2x1bW5zIiwic2V0TWF4Q29sdW1ucyIsIndpZGdldExvYWRlZCIsInNldFdpZGdldExvYWRlZCIsImNvbmZpZyIsImNoaWxkTGlzdCIsInN1YnRyZWUiLCJzY3JlZW5TaXplQ2hlY2siLCJicmVha3BvaW50c01hcCIsInJlZHVjZSIsIm1hcCIsImJyZWFrcG9pbnQiLCJmb3IiLCJtb2JpbGUiLCJ0YWJsZXQiLCJkZXNrdG9wIiwid2lkdGgiLCJ3aW5kb3ciLCJpbm5lcldpZHRoIiwidW5kZWZpbmVkIiwiY29sdW1ucyIsInNldEdyaWRDb2x1bW5zIiwiY29sdW1uQXJyYXkiLCJzcGxpdCIsIm1heENvbHVtbkFycmF5Iiwic2xpY2UiLCJsZW5ndGgiLCJwdXNoIiwidW5zaGlmdCIsInNwbGljZSIsImpvaW4iLCJ0b2dnbGVUckNvbGxhcHNlIiwiZXZlbnQiLCJjaGV2cm9uQnRuIiwibm90Q29sbGFwc2VkIiwiZG9jdW1lbnQiLCJxdWVyeVNlbGVjdG9yQWxsIiwiZm9yRWFjaCIsImNoZXZyb25Sb3ciLCJyb3dCdG4iLCJwYXJlbnRFbGVtZW50IiwicXVlcnlTZWxlY3RvciIsImNsYXNzTGlzdCIsInRvZ2dsZSIsInRhcmdldCIsImNsb3Nlc3QiLCJyZW5kZXJDaGV2cm9uIiwicm93Iiwic2VsZWN0VEgiLCJleHRyYVRIIiwiaW5zZXJ0QWRqYWNlbnRIVE1MIiwic2VsZWN0VEQiLCJib3JkZXJDbGFzcyIsImNsaWNrYWJsZUNsYXNzIiwiZXh0cmFURCIsInJlbmRlckNvbGxhcHNpYmxlRGl2IiwiY29sbGFwc2libGVEaXYiLCJtb3ZlQ29sdW1uc0luc2lkZUNvbGxhcHNpYmxlRGl2IiwiZW5kSW5kZXgiLCJUSHMiLCJzdGFydEluZGV4IiwiVEgiLCJhZGQiLCJURHMiLCJURCIsImluZGV4IiwiaGVhZGVycyIsImN1cnJlbnQiLCJjb2xsYXBzaWJsZSIsImNvbGxhcHNpYmxlQ29udGVudCIsImlubmVySFRNTCIsInJlbmRlckVsZW1lbnRzIiwiY2hldnJvbkJ0bnMiLCJhZGRFdmVudExpc3RlbmVyIiwicmVzZXRDb2xsYXBzaWJsZXMiLCJhbGxDb2xsYXBzaWJsZXMiLCJyZW1vdmUiLCJyZXNldEhpZGRlbkNvbHVtbnMiLCJoaWRkZW5Db2x1bW5zIiwiaGlkZGVuQ29sdW1uIiwicmVzZXRDaGV2cm9ucyIsInJvd3MiLCJvblNvcnQiLCJzZXRUaW1lb3V0IiwidXNlRWZmZWN0IiwiaGVhZGVyIiwib2JzZXJ2ZXIiLCJNdXRhdGlvbk9ic2VydmVyIiwiZGlzY29ubmVjdCIsIm9ic2VydmUiLCJzdGF0dXMiLCJyZW1vdmVFdmVudExpc3RlbmVyIiwiX2pzeCIsImNsYXNzTmFtZSIsInJlZiIsImNoaWxkcmVuIl0sIm1hcHBpbmdzIjoiOztJQUdBLE1BQU1BLGlCQUFpQixHQUFHLGlDQUFpQztJQUMzRCxNQUFNQyxvQkFBb0IsR0FBRyx1QkFBdUI7SUFFcEQsTUFBTUMsdUJBQXVCLEdBQUdDLE9BQU8sSUFBSTtNQUN2QyxJQUFJLENBQUNBLE9BQU8sRUFBRTtJQUNWLElBQUEsT0FBTyxJQUFJO0lBQ2YsRUFBQTtJQUVBLEVBQUEsTUFBTUMsTUFBTSxHQUFHRCxPQUFPLENBQUNFLEtBQUssQ0FBQ0MsZ0JBQWdCLENBQUNOLGlCQUFpQixDQUFDLENBQUNPLElBQUksRUFBRTtJQUN2RSxFQUFBLElBQUlILE1BQU0sRUFBRTtRQUNSLE9BQU87SUFBRUksTUFBQUEsUUFBUSxFQUFFUixpQkFBaUI7SUFBRVMsTUFBQUEsS0FBSyxFQUFFTDtTQUFRO0lBQ3pELEVBQUE7TUFFQSxNQUFNTSxNQUFNLEdBQUdQLE9BQU8sQ0FBQ0UsS0FBSyxDQUFDTSxtQkFBbUIsRUFBRUosSUFBSSxFQUFFO0lBQ3hELEVBQUEsSUFBSUcsTUFBTSxFQUFFO1FBQ1IsT0FBTztJQUFFRixNQUFBQSxRQUFRLEVBQUVQLG9CQUFvQjtJQUFFUSxNQUFBQSxLQUFLLEVBQUVDO1NBQVE7SUFDNUQsRUFBQTtNQUVBLE1BQU1FLFNBQVMsR0FBR1QsT0FBTyxDQUFDVSxZQUFZLENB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
