define(['exports', 'react', 'react/jsx-runtime'], (function (exports, react, jsxRuntime) { 'use strict';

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
      react.useEffect(() => {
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
          setTemplateColumns(tableContent.getAttribute("style"));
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
//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiUmVzcG9uc2l2ZURhdGFncmlkVHdvLmpzIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi9zcmMvUmVzcG9uc2l2ZURhdGFncmlkVHdvLmpzeCJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgXCIuL3VpL1Jlc3BvbnNpdmVEYXRhZ3JpZFR3by5jc3NcIjtcbmltcG9ydCB7IHVzZUVmZmVjdCwgdXNlUmVmLCB1c2VTdGF0ZSB9IGZyb20gXCJyZWFjdFwiO1xuXG5leHBvcnQgZnVuY3Rpb24gUmVzcG9uc2l2ZURhdGFncmlkVHdvKHtcbiAgICBicmVha3BvaW50cyxcbiAgICBkYXRhR3JpZFdpZGdldCxcbiAgICBEUyxcbiAgICBmb3JjZUF1dG9GaWxsLFxuICAgIGtlZXBMYXN0Qm9vbGVhbixcbiAgICBSZW5kZXJDaGV2cm9uLFxuICAgIC4uLnJlc3Rcbn0pIHtcbiAgICBjb25zdCBzdHlsZSA9IHJlc3QuY2xhc3MgfHwgXCJcIjtcbiAgICBjb25zdCBkYXRhZ3JpZFdpZGdldFJlZiA9IHVzZVJlZihudWxsKTtcbiAgICBjb25zdCBkYXRhZ3JpZFJvd3NSZWYgPSB1c2VSZWYoW10pO1xuICAgIGNvbnN0IFt0YWJsZUNvbnRlbnQsIHNldFRhYmxlQ29udGVudF0gPSB1c2VTdGF0ZShudWxsKTtcbiAgICBjb25zdCBbY2FuUmVuZGVyLCBzZXRDYW5SZW5kZXJdID0gdXNlU3RhdGUoZmFsc2UpO1xuICAgIGNvbnN0IFt0ZW1wbGF0ZUNvbHVtbnMsIHNldFRlbXBsYXRlQ29sdW1uc10gPSB1c2VTdGF0ZShudWxsKTtcbiAgICBjb25zdCBbc2NyZWVuTW9kZSwgc2V0U2NyZWVuTW9kZV0gPSB1c2VTdGF0ZShudWxsKTtcbiAgICBjb25zdCBbbWF4Q29sdW1ucywgc2V0TWF4Q29sdW1uc10gPSB1c2VTdGF0ZSgxMDApO1xuICAgIGNvbnN0IFt3aWRnZXRMb2FkZWQsIHNldFdpZGdldExvYWRlZF0gPSB1c2VTdGF0ZShmYWxzZSk7XG4gICAgY29uc3QgY29uZmlnID0ge1xuICAgICAgICAvLyBhdHRyaWJ1dGVzOiB0cnVlLFxuICAgICAgICAvLyBhdHRyaWJ1dGVPbGRWYWx1ZTogdHJ1ZSxcbiAgICAgICAgY2hpbGRMaXN0OiB0cnVlLCAvLyBUaGlzIGlzIGEgbXVzdCBoYXZlIGZvciB0aGUgb2JzZXJ2ZXIgd2l0aCBzdWJ0cmVlXG4gICAgICAgIHN1YnRyZWU6IHRydWUgLy8gU2V0IHRvIHRydWUgaWYgY2hhbmdlcyBtdXN0IGFsc28gYmUgb2JzZXJ2ZWQgaW4gZGVzY2VuZGFudHMuXG4gICAgfTtcblxuICAgIGNvbnN0IHNjcmVlblNpemVDaGVjayA9ICgpID0+IHtcbiAgICAgICAgY29uc3QgYnJlYWtwb2ludHNNYXAgPSBicmVha3BvaW50cy5yZWR1Y2UoKG1hcCwgYnJlYWtwb2ludCkgPT4ge1xuICAgICAgICAgICAgbWFwW2JyZWFrcG9pbnQuZm9yXSA9IGJyZWFrcG9pbnQ7XG4gICAgICAgICAgICByZXR1cm4gbWFwO1xuICAgICAgICB9LCB7fSk7XG4gICAgICAgIGNvbnN0IHsgbW9iaWxlLCB0YWJsZXQsIGRlc2t0b3AgfSA9IGJyZWFrcG9pbnRzTWFwO1xuICAgICAgICBjb25zdCB3aWR0aCA9IHdpbmRvdy5pbm5lcldpZHRoO1xuXG4gICAgICAgIGlmIChtb2JpbGUgIT09IHVuZGVmaW5lZCAmJiB3aWR0aCA8PSBtb2JpbGUudmFsdWUpIHtcbiAgICAgICAgICAgIHNldFNjcmVlbk1vZGUoXCJtb2JpbGVcIik7XG4gICAgICAgICAgICBzZXRNYXhDb2x1bW5zKG1vYmlsZS5jb2x1bW5zKTtcbiAgICAgICAgfSBlbHNlIGlmICh0YWJsZXQgIT09IHVuZGVmaW5lZCAmJiB3aWR0aCA8PSB0YWJsZXQudmFsdWUpIHtcbiAgICAgICAgICAgIHNldFNjcmVlbk1vZGUoXCJ0YWJsZXRcIik7XG4gICAgICAgICAgICBzZXRNYXhDb2x1bW5zKHRhYmxldC5jb2x1bW5zKTtcbiAgICAgICAgfSBlbHNlIGlmIChkZXNrdG9wICE9PSB1bmRlZmluZWQgJiYgd2lkdGggPD0gZGVza3RvcC52YWx1ZSkge1xuICAgICAgICAgICAgc2V0U2NyZWVuTW9kZShcImRlc2t0b3BcIik7XG4gICAgICAgICAgICBzZXRNYXhDb2x1bW5zKGRlc2t0b3AuY29sdW1ucyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBzZXRTY3JlZW5Nb2RlKFwibGFyZ2UtZGVza3RvcFwiKTtcbiAgICAgICAgICAgIHNldE1heENvbHVtbnMoMTAwKTtcbiAgICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHNldEdyaWRDb2x1bW5zID0gKCkgPT4ge1xuICAgICAgICBjb25zb2xlLmluZm8oeyB0ZW1wbGF0ZUNvbHVtbnMgfSk7XG4gICAgICAgIGlmICghdGVtcGxhdGVDb2x1bW5zKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBjb2x1bW5BcnJheSA9IHRlbXBsYXRlQ29sdW1ucy5yZXBsYWNlKFwiZ3JpZC10ZW1wbGF0ZS1jb2x1bW5zOiBcIiwgXCJcIikuc3BsaXQoLyAoPyFbXigpXSpcXCkpLyk7XG4gICAgICAgIGNvbnN0IG1heENvbHVtbkFycmF5ID0gY29sdW1uQXJyYXkuc2xpY2UoXG4gICAgICAgICAgICAwLFxuICAgICAgICAgICAgY29sdW1uQXJyYXkubGVuZ3RoIC0gKGNvbHVtbkFycmF5Lmxlbmd0aCAtIG1heENvbHVtbnMpICsgKGtlZXBMYXN0Qm9vbGVhbiA/IC0xIDogMClcbiAgICAgICAgKTtcblxuICAgICAgICBpZiAoa2VlcExhc3RCb29sZWFuKSB7XG4gICAgICAgICAgICBtYXhDb2x1bW5BcnJheS5wdXNoKFwiZml0LWNvbnRlbnQoMTAwJSlcIik7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoUmVuZGVyQ2hldnJvbiA9PT0gXCJyaWdodFwiKSB7XG4gICAgICAgICAgICBtYXhDb2x1bW5BcnJheS5wdXNoKFwiZml0LWNvbnRlbnQoMTAwJSlcIik7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBtYXhDb2x1bW5BcnJheS51bnNoaWZ0KFwiZml0LWNvbnRlbnQoMTAwJSlcIik7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoZm9yY2VBdXRvRmlsbCkge1xuICAgICAgICAgICAgbWF4Q29sdW1uQXJyYXkuc3BsaWNlKDIsIDEsIFwiMWZyXCIpO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHRhYmxlQ29udGVudCkge1xuICAgICAgICAgICAgdGFibGVDb250ZW50LnNldEF0dHJpYnV0ZShcInN0eWxlXCIsIGBncmlkLXRlbXBsYXRlLWNvbHVtbnM6ICR7bWF4Q29sdW1uQXJyYXkuam9pbihcIiBcIikucmVwbGFjZShcIjtcIiwgXCJcIil9O2ApO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgdG9nZ2xlVHJDb2xsYXBzZSA9IChldmVudCwgY2hldnJvbkJ0bikgPT4ge1xuICAgICAgICBjb25zdCBub3RDb2xsYXBzZWQgPSBbXG4gICAgICAgICAgICAuLi5kb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKFwiLnRyLXJlc3AtY29sbGFwc2libGU6bm90KC50ci1yZXNwLWNvbGxhcHNpYmxlLS1jb2xsYXBzZWQpXCIpXG4gICAgICAgIF07XG4gICAgICAgIGlmIChub3RDb2xsYXBzZWQubGVuZ3RoKSB7XG4gICAgICAgICAgICBub3RDb2xsYXBzZWQuZm9yRWFjaChjaGV2cm9uUm93ID0+IHtcbiAgICAgICAgICAgICAgICBjb25zdCByb3dCdG4gPSBjaGV2cm9uUm93LnBhcmVudEVsZW1lbnQucXVlcnlTZWxlY3RvcihcIi5idG4tdGQtcmVzcC1jb2xsYXBzZVwiKTtcbiAgICAgICAgICAgICAgICBpZiAocm93QnRuICE9PSBjaGV2cm9uQnRuKSB7XG4gICAgICAgICAgICAgICAgICAgIGNoZXZyb25Sb3cuY2xhc3NMaXN0LnRvZ2dsZShcInRyLXJlc3AtY29sbGFwc2libGUtLWNvbGxhcHNlZFwiKTtcbiAgICAgICAgICAgICAgICAgICAgY2hldnJvblJvdy5wYXJlbnRFbGVtZW50XG4gICAgICAgICAgICAgICAgICAgICAgICAucXVlcnlTZWxlY3RvcihcIi5idG4tdGQtcmVzcC1jb2xsYXBzZVwiKVxuICAgICAgICAgICAgICAgICAgICAgICAgLmNsYXNzTGlzdC50b2dnbGUoXCJidG4tdGQtcmVzcC1jb2xsYXBzZS0tYWN0aXZlXCIpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG5cbiAgICAgICAgY2hldnJvbkJ0bi5jbGFzc0xpc3QudG9nZ2xlKFwiYnRuLXRkLXJlc3AtY29sbGFwc2UtLWFjdGl2ZVwiKTtcbiAgICAgICAgZXZlbnQudGFyZ2V0XG4gICAgICAgICAgICAuY2xvc2VzdChcIi50clwiKVxuICAgICAgICAgICAgLnF1ZXJ5U2VsZWN0b3IoXCIudHItcmVzcC1jb2xsYXBzaWJsZVwiKVxuICAgICAgICAgICAgLmNsYXNzTGlzdC50b2dnbGUoXCJ0ci1yZXNwLWNvbGxhcHNpYmxlLS1jb2xsYXBzZWRcIik7XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgdGhlIGNvbHVtbiB0byBpbnNlcnQgdGhlIGNoZXZyb25cbiAgICBjb25zdCByZW5kZXJDaGV2cm9uID0gKHJvdykgPT4ge1xuICAgICAgICAvLyBDaGVjayBmaXJzdCBUSCBpZiB0aGVyZSBpcyBubyBjaGV2cm9uIHByZXNlbnRcbiAgICAgICAgaWYgKCFyb3cucXVlcnlTZWxlY3RvcihcIi50aC5jaGV2cm9uLXRoXCIpKSB7XG4gICAgICAgICAgICBjb25zdCBzZWxlY3RUSCA9XG4gICAgICAgICAgICAgICAgUmVuZGVyQ2hldnJvbiA9PT0gXCJsZWZ0XCJcbiAgICAgICAgICAgICAgICAgICAgPyByb3cucXVlcnlTZWxlY3RvcihcIi50aFwiKVxuICAgICAgICAgICAgICAgICAgICA6IHJvdy5xdWVyeVNlbGVjdG9yKGAudGg6bnRoLWNoaWxkKCR7bWF4Q29sdW1ucyArIDF9KWApO1xuICAgICAgICAgICAgY29uc3QgZXh0cmFUSCA9IGA8ZGl2IGNsYXNzPVwidGggY2hldnJvbi10aFwiIHJvbGU9XCJjb2x1bW5oZWFkZXJcIj48ZGl2IGNsYXNzPVwiY29sdW1uLWNvbnRhaW5lclwiPiZuYnNwOzwvZGl2PjwvZGl2PmA7XG4gICAgICAgICAgICBpZiAoc2VsZWN0VEggJiYgc2VsZWN0VEgucXVlcnlTZWxlY3RvcihcIi50ZC1jdXN0b20tY29udGVudFwiKSAmJiBSZW5kZXJDaGV2cm9uID09PSBcImxlZnRcIikge1xuICAgICAgICAgICAgICAgIHNlbGVjdFRILmluc2VydEFkamFjZW50SFRNTChcImFmdGVyZW5kXCIsIGV4dHJhVEgpO1xuICAgICAgICAgICAgfSBlbHNlIGlmIChzZWxlY3RUSCkge1xuICAgICAgICAgICAgICAgIHNlbGVjdFRILmluc2VydEFkamFjZW50SFRNTChcImJlZm9yZWJlZ2luXCIsIGV4dHJhVEgpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gQ2hlY2sgZmlyc3QgVEQgaWYgdGhlcmUgaXMgbm8gY2hldnJvbiBwcmVzZW50XG4gICAgICAgIGlmICghcm93LnF1ZXJ5U2VsZWN0b3IoXCIudGQuY2hldnJvbi10ZFwiKSkge1xuICAgICAgICAgICAgY29uc3Qgc2VsZWN0VEQgPVxuICAgICAgICAgICAgICAgIFJlbmRlckNoZXZyb24gPT09IFwibGVmdFwiXG4gICAgICAgICAgICAgICAgICAgID8gcm93LnF1ZXJ5U2VsZWN0b3IoXCIudGRcIilcbiAgICAgICAgICAgICAgICAgICAgOiByb3cucXVlcnlTZWxlY3RvcihgLnRkOm50aC1jaGlsZCgke21heENvbHVtbnMgKyAxfSlgKTtcbiAgICAgICAgICAgIGNvbnN0IGJvcmRlckNsYXNzID0gcm93LnF1ZXJ5U2VsZWN0b3IoXCIudGQtYm9yZGVyc1wiKSA/IFwidGQtYm9yZGVycyBcIiA6IFwiXCI7XG4gICAgICAgICAgICBjb25zdCBjbGlja2FibGVDbGFzcyA9IHJvdy5xdWVyeVNlbGVjdG9yKFwiLnRkLmNsaWNrYWJsZVwiKSA/IFwiY2xpY2thYmxlXCIgOiBcIlwiO1xuICAgICAgICAgICAgY29uc3QgZXh0cmFURCA9IGA8ZGl2IGNsYXNzPVwidGQgY2hldnJvbi10ZCBidG4tdGQtcmVzcC1jb2xsYXBzZSAke2JvcmRlckNsYXNzfSR7Y2xpY2thYmxlQ2xhc3N9XCIgcm9sZT1cImdyaWRjZWxsXCI+PGRpdiBjbGFzcz1cInRkLWN1c3RvbS1jb250ZW50XCI+PHN2ZyBoZWlnaHQ9XCIxNlwiIHdpZHRoPVwiMTZcIiB2aWV3Qm94PVwiMCAwIDE2IDE2XCIgeG1sbnM9XCJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2Z1wiIGZpbGw9XCJjdXJyZW50Q29sb3JcIj48cGF0aCBkPVwiTTguMDAwMDQgMTEuMTM2OUM4LjIxMDMzIDExLjEzNjkgOC4zODc0MSAxMS4wNTM5IDguNTQ3ODkgMTAuODkzNEwxMi40OTM1IDYuODUzNjhDMTIuNjIwOCA2LjcyMDg3IDEyLjY4NzIgNi41NjU5MiAxMi42ODcyIDYuMzc3NzdDMTIuNjg3MiA1Ljk5MDQgMTIuMzgyOSA1LjY4NjA0IDEyLjAwNjYgNS42ODYwNEMxMS44MjM5IDUuNjg2MDQgMTEuNjQ2OSA1Ljc2MzUxIDExLjUwODUgNS45MDE4Nkw4LjAwNTU3IDkuNTA0MzlMNC40OTE1OCA1LjkwMTg2QzQuMzU4NzYgNS43NjkwNCA0LjE4NzIyIDUuNjg2MDQgMy45OTM1MyA1LjY4NjA0QzMuNjE3MjMgNS42ODYwNCAzLjMxMjg3IDUuOTkwNCAzLjMxMjg3IDYuMzc3NzdDMy4zMTI4NyA2LjU2MDM4IDMuMzg0ODEgNi43MjA4NyAzLjUxMjA4IDYuODUzNjhMNy40NTc3MiAxMC44OTM0QzcuNjIzNzQgMTEuMDU5NCA3Ljc5NTI5IDExLjEzNjkgOC4wMDAwNCAxMS4xMzY5WlwiLz48L3N2Zz48L2Rpdj48L2Rpdj5gO1xuICAgICAgICAgICAgaWYgKHNlbGVjdFREICYmIHNlbGVjdFRELnF1ZXJ5U2VsZWN0b3IoXCIudGQtY3VzdG9tLWNvbnRlbnRcIikgJiYgUmVuZGVyQ2hldnJvbiA9PT0gXCJsZWZ0XCIpIHtcbiAgICAgICAgICAgICAgICBzZWxlY3RURC5pbnNlcnRBZGphY2VudEhUTUwoXCJhZnRlcmVuZFwiLCBleHRyYVREKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoc2VsZWN0VEQpIHtcbiAgICAgICAgICAgICAgICBzZWxlY3RURC5pbnNlcnRBZGphY2VudEhUTUwoXCJiZWZvcmViZWdpblwiLCBleHRyYVREKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHJlbmRlckNvbGxhcHNpYmxlRGl2ID0gKHJvdykgPT4ge1xuICAgICAgICBjb25zdCBjb2xsYXBzaWJsZURpdiA9IGA8ZGl2IGNsYXNzPVwidHItcmVzcC1jb2xsYXBzaWJsZSB0ci1yZXNwLWNvbGxhcHNpYmxlLS1jb2xsYXBzZWRcIj48L2Rpdj5gO1xuICAgICAgICBpZiAoIXJvdy5xdWVyeVNlbGVjdG9yKFwiLnRyLXJlc3AtY29sbGFwc2libGVcIikpIHtcbiAgICAgICAgICAgIHJvdy5pbnNlcnRBZGphY2VudEhUTUwoXCJiZWZvcmVlbmRcIiwgY29sbGFwc2libGVEaXYpO1xuICAgICAgICB9XG4gICAgfTtcblxuICAgIGNvbnN0IG1vdmVDb2x1bW5zSW5zaWRlQ29sbGFwc2libGVEaXYgPSAocm93KSA9PiB7XG4gICAgICAgIGNvbnN0IGVuZEluZGV4ID0ga2VlcExhc3RCb29sZWFuID8gLTEgOiAwO1xuICAgICAgICBjb25zdCBUSHMgPSBbLi4ucm93LnF1ZXJ5U2VsZWN0b3JBbGwoXCIudGhcIildO1xuXG4gICAgICAgIGlmIChUSHMubGVuZ3RoKSB7XG4gICAgICAgICAgICBjb25zdCBzdGFydEluZGV4ID0gVEhzLmxlbmd0aCAtIChUSHMubGVuZ3RoIC0gbWF4Q29sdW1ucykgKyAoa2VlcExhc3RCb29sZWFuID8gLTEgOiAwKTtcblxuICAgICAgICAgICAgaWYgKGtlZXBMYXN0Qm9vbGVhbikge1xuICAgICAgICAgICAgICAgIFRIcy5zbGljZShzdGFydEluZGV4LCBlbmRJbmRleCkuZm9yRWFjaChUSCA9PiB7XG4gICAgICAgICAgICAgICAgICAgIFRILmNsYXNzTGlzdC5hZGQoXCJoaWRkZW5cIik7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIFRIcy5zbGljZShzdGFydEluZGV4KS5mb3JFYWNoKFRIID0+IHtcbiAgICAgICAgICAgICAgICAgICAgVEguY2xhc3NMaXN0LmFkZChcImhpZGRlblwiKTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IFREcyA9IFsuLi5yb3cucXVlcnlTZWxlY3RvckFsbChcIi50ZFwiKV07XG4gICAgICAgIGlmIChURHMubGVuZ3RoKSB7XG4gICAgICAgICAgICBjb25zdCBzdGFydEluZGV4ID0gVERzLmxlbmd0aCAtIChURHMubGVuZ3RoIC0gbWF4Q29sdW1ucykgKyAoa2VlcExhc3RCb29sZWFuID8gLTEgOiAwKTtcblxuICAgICAgICAgICAgaWYgKGtlZXBMYXN0Qm9vbGVhbikge1xuICAgICAgICAgICAgICAgIFREcy5zbGljZShzdGFydEluZGV4LCBlbmRJbmRleCkuZm9yRWFjaCgoVEQsIGluZGV4KSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIFRELmNsYXNzTGlzdC5hZGQoXCJoaWRkZW5cIik7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGhlYWRlcnMgPSBbXG4gICAgICAgICAgICAgICAgICAgICAgICAuLi5kYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LnF1ZXJ5U2VsZWN0b3JBbGwoXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgJy53aWRnZXQtZGF0YWdyaWQgLnRyW3JvbGU9XCJyb3dcIl06Zmlyc3QtY2hpbGQgLnRoLmhpZGRlbidcbiAgICAgICAgICAgICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgICAgICAgXTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgY29sbGFwc2libGUgPSByb3cucXVlcnlTZWxlY3RvcihcIi50ci1yZXNwLWNvbGxhcHNpYmxlXCIpO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBjb2xsYXBzaWJsZUNvbnRlbnQgPSBgPGRpdiBjbGFzcz1cInRyLXJlc3AtY29sbGFwc2libGVfX2l0ZW1cIj5cbiAgICAgICAgICAgICAgICAgICAgICAgIDxwIGNsYXNzPVwidGQtdGV4dCB0ZXh0LWJvbGQgbm9tYXJnaW5cIj4ke2hlYWRlcnNbaW5kZXhdPy5xdWVyeVNlbGVjdG9yKFwic3BhblwiKS5pbm5lckhUTUx9PC9wPlxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGQtdGV4dFwiPiR7VEQucXVlcnlTZWxlY3RvcihcInNwYW5cIik/LmlubmVySFRNTH08L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgICAgICA8L2Rpdj5gO1xuICAgICAgICAgICAgICAgICAgICBjb2xsYXBzaWJsZS5pbnNlcnRBZGphY2VudEhUTUwoXCJiZWZvcmVlbmRcIiwgY29sbGFwc2libGVDb250ZW50KTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgVERzLnNsaWNlKHN0YXJ0SW5kZXgpLmZvckVhY2goKFRELCBpbmRleCkgPT4ge1xuICAgICAgICAgICAgICAgICAgICBURC5jbGFzc0xpc3QuYWRkKFwiaGlkZGVuXCIpO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBoZWFkZXJzID0gW1xuICAgICAgICAgICAgICAgICAgICAgICAgLi4uZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudC5xdWVyeVNlbGVjdG9yQWxsKFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICcud2lkZ2V0LWRhdGFncmlkIC50cltyb2xlPVwicm93XCJdOmZpcnN0LWNoaWxkIC50aC5oaWRkZW4nXG4gICAgICAgICAgICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgICAgICAgIF07XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGNvbGxhcHNpYmxlID0gcm93LnF1ZXJ5U2VsZWN0b3IoXCIudHItcmVzcC1jb2xsYXBzaWJsZVwiKTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgY29sbGFwc2libGVDb250ZW50ID0gYDxkaXYgY2xhc3M9XCJ0ci1yZXNwLWNvbGxhcHNpYmxlX19pdGVtXCI+XG4gICAgICAgICAgICAgICAgICAgIDxwIGNsYXNzPVwidGQtdGV4dCB0ZXh0LWJvbGQgbm9tYXJnaW5cIj4ke2hlYWRlcnNbaW5kZXhdPy5xdWVyeVNlbGVjdG9yKFwic3BhblwiKS5pbm5lckhUTUx9PC9wPlxuICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0ZC10ZXh0XCI+JHtURC5xdWVyeVNlbGVjdG9yKFwic3BhblwiKT8uaW5uZXJIVE1MfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgPC9kaXY+YDtcbiAgICAgICAgICAgICAgICAgICAgY29sbGFwc2libGUuaW5zZXJ0QWRqYWNlbnRIVE1MKFwiYmVmb3JlZW5kXCIsIGNvbGxhcHNpYmxlQ29udGVudCk7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCByZW5kZXJFbGVtZW50cyA9ICgpID0+IHtcbiAgICAgICAgLy8gUHJvY2VzcyBlYWNoIHJvd1xuICAgICAgICBkYXRhZ3JpZFJvd3NSZWYuY3VycmVudC5mb3JFYWNoKHJvdyA9PiB7XG4gICAgICAgICAgICByZW5kZXJDb2xsYXBzaWJsZURpdihyb3cpO1xuICAgICAgICAgICAgbW92ZUNvbHVtbnNJbnNpZGVDb2xsYXBzaWJsZURpdihyb3cpO1xuICAgICAgICAgICAgcmVuZGVyQ2hldnJvbihyb3cpO1xuICAgICAgICB9KTtcblxuICAgICAgICBjb25zdCBjaGV2cm9uQnRucyA9IFsuLi5kYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LnF1ZXJ5U2VsZWN0b3JBbGwoXCIuYnRuLXRkLXJlc3AtY29sbGFwc2VcIildO1xuICAgICAgICBjaGV2cm9uQnRucy5mb3JFYWNoKGNoZXZyb25CdG4gPT5cbiAgICAgICAgICAgIGNoZXZyb25CdG4uYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsIGV2ZW50ID0+IHRvZ2dsZVRyQ29sbGFwc2UoZXZlbnQsIGNoZXZyb25CdG4pKVxuICAgICAgICApO1xuICAgIH1cblxuICAgIGNvbnN0IHJlc2V0Q29sbGFwc2libGVzID0gKCkgPT4ge1xuICAgICAgICBjb25zdCBhbGxDb2xsYXBzaWJsZXMgPSBbLi4uKGRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQ/LnF1ZXJ5U2VsZWN0b3JBbGwoXCIudHItcmVzcC1jb2xsYXBzaWJsZVwiKSB8fCBbXSldO1xuICAgICAgICBhbGxDb2xsYXBzaWJsZXMuZm9yRWFjaChjb2xsYXBzaWJsZSA9PiBjb2xsYXBzaWJsZS5yZW1vdmUoKSk7XG4gICAgfVxuXG4gICAgY29uc3QgcmVzZXRIaWRkZW5Db2x1bW5zID0gKCkgPT4ge1xuICAgICAgICBjb25zdCBoaWRkZW5Db2x1bW5zID0gWy4uLmRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQ/LnF1ZXJ5U2VsZWN0b3JBbGwoXCIudGguaGlkZGVuLCAudGQuaGlkZGVuXCIpXTtcbiAgICAgICAgaGlkZGVuQ29sdW1ucy5mb3JFYWNoKGhpZGRlbkNvbHVtbiA9PiBoaWRkZW5Db2x1bW4uY2xhc3NMaXN0LnJlbW92ZShcImhpZGRlblwiKSk7XG4gICAgfVxuXG4gICAgY29uc3QgcmVzZXRDaGV2cm9ucyA9ICgpID0+IHtcbiAgICAgICAgY29uc3Qgcm93cyA9IFsuLi5kYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJy50cltyb2xlPVwicm93XCJdJyldO1xuICAgICAgICByb3dzLmZvckVhY2gocm93ID0+IHtcbiAgICAgICAgICAgIHJvdy5xdWVyeVNlbGVjdG9yKFwiLnRoLmNoZXZyb24tdGhcIik/LnJlbW92ZSgpO1xuICAgICAgICAgICAgcm93LnF1ZXJ5U2VsZWN0b3IoXCIudGQuY2hldnJvbi10ZFwiKT8ucmVtb3ZlKCk7XG4gICAgICAgIH0pO1xuICAgIH1cblxuICAgIGNvbnN0IG9uU29ydCA9ICgpID0+IHtcbiAgICAgICAgc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgICAgICByZXNldENvbGxhcHNpYmxlcygpO1xuICAgICAgICAgICAgcmVzZXRIaWRkZW5Db2x1bW5zKCk7XG4gICAgICAgICAgICByZXNldENoZXZyb25zKCk7XG4gICAgICAgICAgICByZW5kZXJFbGVtZW50cygpO1xuICAgICAgICB9LCAxMDApO1xuICAgIH1cblxuICAgIHVzZUVmZmVjdCgoKSA9PiB7XG4gICAgICAgIGlmIChjYW5SZW5kZXIgJiYgc2NyZWVuTW9kZSAmJiBkYXRhZ3JpZFJvd3NSZWYuY3VycmVudC5sZW5ndGgpIHtcbiAgICAgICAgICAgIGNvbnN0IGhlYWRlcnMgPSBbLi4uZGF0YWdyaWRSb3dzUmVmLmN1cnJlbnRbMF0ucXVlcnlTZWxlY3RvckFsbChcIi50aFwiKV07XG5cbiAgICAgICAgICAgIC8vIEZvciBkZXNrdG9wIGxlYXZlIC8gcmVzdG9yZSBkZWZhdWx0LiBGb3Igb3RoZXIgc2l0dWF0aW9ucyB1cGRhdGUgdG8gbW9iaWxlIC8gdGFibGV0IGNvbHVtbnNcbiAgICAgICAgICAgIGlmIChzY3JlZW5Nb2RlID09PSBcImxhcmdlLWRlc2t0b3BcIikge1xuICAgICAgICAgICAgICAgIGlmICh0YWJsZUNvbnRlbnQpIHtcbiAgICAgICAgICAgICAgICAgICAgdGFibGVDb250ZW50Py5zZXRBdHRyaWJ1dGUoXCJzdHlsZVwiLCB0ZW1wbGF0ZUNvbHVtbnMpO1xuICAgICAgICAgICAgICAgICAgICByZXNldENvbGxhcHNpYmxlcygpO1xuICAgICAgICAgICAgICAgICAgICByZXNldEhpZGRlbkNvbHVtbnMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRDaGV2cm9ucygpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgaWYgKHRhYmxlQ29udGVudCkge1xuICAgICAgICAgICAgICAgICAgICBzZXRHcmlkQ29sdW1ucygpO1xuICAgICAgICAgICAgICAgICAgICByZXNldENvbGxhcHNpYmxlcygpO1xuICAgICAgICAgICAgICAgICAgICByZXNldEhpZGRlbkNvbHVtbnMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRDaGV2cm9ucygpO1xuICAgICAgICAgICAgICAgICAgICByZW5kZXJFbGVtZW50cygpO1xuICAgICAgICAgICAgICAgICAgICBoZWFkZXJzLmZvckVhY2goaGVhZGVyID0+IGhlYWRlci5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgb25Tb3J0KSk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gRGV0ZWN0IGEgY2hhbmdlIGluIERhdGEgZ3JpZCAyIGFmdGVyIHRoZSBpbml0aWFsIHJlbmRlcmluZyBvZiBldmVyeXRoaW5nXG4gICAgICAgIGNvbnN0IG9ic2VydmVyID0gbmV3IE11dGF0aW9uT2JzZXJ2ZXIoKCkgPT4ge1xuICAgICAgICAgICAgb2JzZXJ2ZXIuZGlzY29ubmVjdCgpO1xuICAgICAgICAgICAgaWYgKGRhdGFncmlkUm93c1JlZi5jdXJyZW50ICE9PSBkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LnF1ZXJ5U2VsZWN0b3JBbGwoXCIudHJbcm9sZT1yb3ddXCIpKSB7XG4gICAgICAgICAgICAgICAgZGF0YWdyaWRSb3dzUmVmLmN1cnJlbnQgPSBbLi4uZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudC5xdWVyeVNlbGVjdG9yQWxsKFwiLnRyW3JvbGU9cm93XVwiKV07XG4gICAgICAgICAgICAgICAgaWYgKHNjcmVlbk1vZGUgIT09IFwibGFyZ2UtZGVza3RvcFwiKSB7XG4gICAgICAgICAgICAgICAgICAgIHJlc2V0Q29sbGFwc2libGVzKCk7XG4gICAgICAgICAgICAgICAgICAgIHJlc2V0SGlkZGVuQ29sdW1ucygpO1xuICAgICAgICAgICAgICAgICAgICByZXNldENoZXZyb25zKCk7XG4gICAgICAgICAgICAgICAgICAgIHJlbmRlckVsZW1lbnRzKCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBvYnNlcnZlci5vYnNlcnZlKGRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQsIGNvbmZpZyk7XG4gICAgICAgIH0pO1xuXG4gICAgICAgIGlmIChkYXRhZ3JpZFdpZGdldFJlZiAmJiBkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50KSB7XG4gICAgICAgICAgICBvYnNlcnZlci5vYnNlcnZlKGRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQsIGNvbmZpZyk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gKCkgPT4gb2JzZXJ2ZXIuZGlzY29ubmVjdCgpO1xuICAgIH0pO1xuXG4gICAgdXNlRWZmZWN0KCgpID0+IHtcbiAgICAgICAgaWYgKERTICYmIERTLnN0YXR1cyA9PT0gXCJhdmFpbGFibGVcIiAmJiB3aWRnZXRMb2FkZWQgPT09IHRydWUpIHtcbiAgICAgICAgICAgIGlmIChkYXRhZ3JpZFJvd3NSZWYuY3VycmVudCAhPT0gZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudC5xdWVyeVNlbGVjdG9yQWxsKFwiLnRyW3JvbGU9cm93XVwiKSkge1xuICAgICAgICAgICAgICAgIGRhdGFncmlkUm93c1JlZi5jdXJyZW50ID0gWy4uLmRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQucXVlcnlTZWxlY3RvckFsbChcIi50cltyb2xlPXJvd11cIildO1xuICAgICAgICAgICAgICAgIHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgICAgICAgICAgICBpZiAoc2NyZWVuTW9kZSAhPT0gXCJsYXJnZS1kZXNrdG9wXCIpIHtcbiAgICAgICAgICAgICAgICAgICAgICAgIHJlc2V0Q29sbGFwc2libGVzKCk7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXNldEhpZGRlbkNvbHVtbnMoKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIHJlc2V0Q2hldnJvbnMoKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIHJlbmRlckVsZW1lbnRzKCk7XG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9LCAyMDApO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfSk7XG5cbiAgICB1c2VFZmZlY3QoKCkgPT4ge1xuICAgICAgICBjb25zdCBvYnNlcnZlciA9IG5ldyBNdXRhdGlvbk9ic2VydmVyKCgpID0+IHtcbiAgICAgICAgICAgIG9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICAgICAgICAgIGlmIChkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50KSB7XG4gICAgICAgICAgICAgICAgc2V0VGFibGVDb250ZW50KFxuICAgICAgICAgICAgICAgICAgICBkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LnF1ZXJ5U2VsZWN0b3IoXCIud2lkZ2V0LWRhdGFncmlkIC53aWRnZXQtZGF0YWdyaWQtZ3JpZC50YWJsZVwiKVxuICAgICAgICAgICAgICAgICk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBvYnNlcnZlci5vYnNlcnZlKGRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQsIGNvbmZpZyk7XG4gICAgICAgIH0pO1xuXG4gICAgICAgIGlmIChkYXRhZ3JpZFdpZGdldFJlZiAmJiBkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50KSB7XG4gICAgICAgICAgICBvYnNlcnZlci5vYnNlcnZlKGRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQsIGNvbmZpZyk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gKCkgPT4gb2JzZXJ2ZXIuZGlzY29ubmVjdCgpO1xuICAgIH0sIFtdKTtcblxuICAgIHVzZUVmZmVjdCgoKSA9PiB7XG4gICAgICAgIGlmICh0YWJsZUNvbnRlbnQpIHtcbiAgICAgICAgICAgIHNldFRlbXBsYXRlQ29sdW1ucyh0YWJsZUNvbnRlbnQuZ2V0QXR0cmlidXRlKFwic3R5bGVcIikpO1xuICAgICAgICAgICAgc2NyZWVuU2l6ZUNoZWNrKCk7XG4gICAgICAgICAgICBzZXRDYW5SZW5kZXIodHJ1ZSk7XG4gICAgICAgIH1cbiAgICB9LCBbdGFibGVDb250ZW50XSk7XG5cbiAgICB1c2VFZmZlY3QoKCkgPT4ge1xuICAgICAgICBpZiAoY2FuUmVuZGVyKSB7XG4gICAgICAgICAgICBzY3JlZW5TaXplQ2hlY2soKTtcbiAgICAgICAgICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKFwicmVzaXplXCIsIHNjcmVlblNpemVDaGVjayk7XG4gICAgICAgICAgICBzZXRXaWRnZXRMb2FkZWQodHJ1ZSk7XG4gICAgICAgICAgICByZXR1cm4gKCkgPT4gd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoXCJyZXNpemVcIiwgc2NyZWVuU2l6ZUNoZWNrKTtcbiAgICAgICAgfVxuICAgIH0sIFtjYW5SZW5kZXJdKTtcblxuICAgIHJldHVybiAoXG4gICAgICAgIDxkaXYgY2xhc3NOYW1lPXtgcmVzcG9uc2l2ZS1kYXRhZ3JpZCAke3N0eWxlfWB9IHJlZj17ZGF0YWdyaWRXaWRnZXRSZWZ9PlxuICAgICAgICAgICAge2RhdGFHcmlkV2lkZ2V0fVxuICAgICAgICA8L2Rpdj5cbiAgICApO1xufVxuIl0sIm5hbWVzIjpbIlJlc3BvbnNpdmVEYXRhZ3JpZFR3byIsImJyZWFrcG9pbnRzIiwiZGF0YUdyaWRXaWRnZXQiLCJEUyIsImZvcmNlQXV0b0ZpbGwiLCJrZWVwTGFzdEJvb2xlYW4iLCJSZW5kZXJDaGV2cm9uIiwicmVzdCIsInN0eWxlIiwiY2xhc3MiLCJkYXRhZ3JpZFdpZGdldFJlZiIsInVzZVJlZiIsImRhdGFncmlkUm93c1JlZiIsInRhYmxlQ29udGVudCIsInNldFRhYmxlQ29udGVudCIsInVzZVN0YXRlIiwiY2FuUmVuZGVyIiwic2V0Q2FuUmVuZGVyIiwidGVtcGxhdGVDb2x1bW5zIiwic2V0VGVtcGxhdGVDb2x1bW5zIiwic2NyZWVuTW9kZSIsInNldFNjcmVlbk1vZGUiLCJtYXhDb2x1bW5zIiwic2V0TWF4Q29sdW1ucyIsIndpZGdldExvYWRlZCIsInNldFdpZGdldExvYWRlZCIsImNvbmZpZyIsImNoaWxkTGlzdCIsInN1YnRyZWUiLCJzY3JlZW5TaXplQ2hlY2siLCJicmVha3BvaW50c01hcCIsInJlZHVjZSIsIm1hcCIsImJyZWFrcG9pbnQiLCJmb3IiLCJtb2JpbGUiLCJ0YWJsZXQiLCJkZXNrdG9wIiwid2lkdGgiLCJ3aW5kb3ciLCJpbm5lcldpZHRoIiwidW5kZWZpbmVkIiwidmFsdWUiLCJjb2x1bW5zIiwic2V0R3JpZENvbHVtbnMiLCJjb25zb2xlIiwiaW5mbyIsImNvbHVtbkFycmF5IiwicmVwbGFjZSIsInNwbGl0IiwibWF4Q29sdW1uQXJyYXkiLCJzbGljZSIsImxlbmd0aCIsInB1c2giLCJ1bnNoaWZ0Iiwic3BsaWNlIiwic2V0QXR0cmlidXRlIiwiam9pbiIsInRvZ2dsZVRyQ29sbGFwc2UiLCJldmVudCIsImNoZXZyb25CdG4iLCJub3RDb2xsYXBzZWQiLCJkb2N1bWVudCIsInF1ZXJ5U2VsZWN0b3JBbGwiLCJmb3JFYWNoIiwiY2hldnJvblJvdyIsInJvd0J0biIsInBhcmVudEVsZW1lbnQiLCJxdWVyeVNlbGVjdG9yIiwiY2xhc3NMaXN0IiwidG9nZ2xlIiwidGFyZ2V0IiwiY2xvc2VzdCIsInJlbmRlckNoZXZyb24iLCJyb3ciLCJzZWxlY3RUSCIsImV4dHJhVEgiLCJpbnNlcnRBZGphY2VudEhUTUwiLCJzZWxlY3RURCIsImJvcmRlckNsYXNzIiwiY2xpY2thYmxlQ2xhc3MiLCJleHRyYVREIiwicmVuZGVyQ29sbGFwc2libGVEaXYiLCJjb2xsYXBzaWJsZURpdiIsIm1vdmVDb2x1bW5zSW5zaWRlQ29sbGFwc2libGVEaXYiLCJlbmRJbmRleCIsIlRIcyIsInN0YXJ0SW5kZXgiLCJUSCIsImFkZCIsIlREcyIsIlREIiwiaW5kZXgiLCJoZWFkZXJzIiwiY3VycmVudCIsImNvbGxhcHNpYmxlIiwiY29sbGFwc2libGVDb250ZW50IiwiaW5uZXJIVE1MIiwicmVuZGVyRWxlbWVudHMiLCJjaGV2cm9uQnRucyIsImFkZEV2ZW50TGlzdGVuZXIiLCJyZXNldENvbGxhcHNpYmxlcyIsImFsbENvbGxhcHNpYmxlcyIsInJlbW92ZSIsInJlc2V0SGlkZGVuQ29sdW1ucyIsImhpZGRlbkNvbHVtbnMiLCJoaWRkZW5Db2x1bW4iLCJyZXNldENoZXZyb25zIiwicm93cyIsIm9uU29ydCIsInNldFRpbWVvdXQiLCJ1c2VFZmZlY3QiLCJoZWFkZXIiLCJvYnNlcnZlciIsIk11dGF0aW9uT2JzZXJ2ZXIiLCJkaXNjb25uZWN0Iiwib2JzZXJ2ZSIsInN0YXR1cyIsImdldEF0dHJpYnV0ZSIsInJlbW92ZUV2ZW50TGlzdGVuZXIiLCJfanN4IiwiY2xhc3NOYW1lIiwicmVmIiwiY2hpbGRyZW4iXSwibWFwcGluZ3MiOiI7O0lBR08sU0FBU0EscUJBQXFCQSxDQUFDO01BQ2xDQyxXQUFXO01BQ1hDLGNBQWM7TUFDZEMsRUFBRTtNQUNGQyxhQUFhO01BQ2JDLGVBQWU7TUFDZkMsYUFBYTtNQUNiLEdBQUdDO0lBQ1AsQ0FBQyxFQUFFO0lBQ0MsRUFBQSxNQUFNQyxLQUFLLEdBQUdELElBQUksQ0FBQ0UsS0FBSyxJQUFJLEVBQUU7SUFDOUIsRUFBQSxNQUFNQyxpQkFBaUIsR0FBR0MsWUFBTSxDQUFDLElBQUksQ0FBQztJQUN0QyxFQUFBLE1BQU1DLGVBQWUsR0FBR0QsWUFBTSxDQUFDLEVBQUUsQ0FBQztNQUNsQyxNQUFNLENBQUNFLFlBQVksRUFBRUMsZUFBZSxDQUFDLEdBQUdDLGNBQVEsQ0FBQyxJQUFJLENBQUM7TUFDdEQsTUFBTSxDQUFDQyxTQUFTLEVBQUVDLFlBQVksQ0FBQyxHQUFHRixjQUFRLENBQUMsS0FBSyxDQUFDO01BQ2pELE1BQU0sQ0FBQ0csZUFBZSxFQUFFQyxrQkFBa0IsQ0FBQyxHQUFHSixjQUFRLENBQUMsSUFBSSxDQUFDO01BQzVELE1BQU0sQ0FBQ0ssVUFBVSxFQUFFQyxhQUFhLENBQUMsR0FBR04sY0FBUSxDQUFDLElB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
