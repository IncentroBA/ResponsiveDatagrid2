import { useRef, useState, useEffect } from 'react';
import { jsx } from 'react/jsx-runtime';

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
  useEffect(() => {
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
      setTemplateColumns(readGridTemplateColumns(tableContent));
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
//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiUmVzcG9uc2l2ZURhdGFncmlkVHdvLm1qcyIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vc3JjL1Jlc3BvbnNpdmVEYXRhZ3JpZFR3by5qc3giXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IFwiLi91aS9SZXNwb25zaXZlRGF0YWdyaWRUd28uY3NzXCI7XG5pbXBvcnQgeyB1c2VFZmZlY3QsIHVzZVJlZiwgdXNlU3RhdGUgfSBmcm9tIFwicmVhY3RcIjtcblxuY29uc3QgR1JJRF9URU1QTEFURV9WQVIgPSBcIi0td2lkZ2V0cy1ncmlkLXRlbXBsYXRlLWNvbHVtbnNcIjtcbmNvbnN0IEdSSURfVEVNUExBVEVfTEVHQUNZID0gXCJncmlkLXRlbXBsYXRlLWNvbHVtbnNcIjtcblxuY29uc3QgcmVhZEdyaWRUZW1wbGF0ZUNvbHVtbnMgPSBlbGVtZW50ID0+IHtcbiAgICBpZiAoIWVsZW1lbnQpIHtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuXG4gICAgY29uc3QgY3NzVmFyID0gZWxlbWVudC5zdHlsZS5nZXRQcm9wZXJ0eVZhbHVlKEdSSURfVEVNUExBVEVfVkFSKS50cmltKCk7XG4gICAgaWYgKGNzc1Zhcikge1xuICAgICAgICByZXR1cm4geyBwcm9wZXJ0eTogR1JJRF9URU1QTEFURV9WQVIsIHZhbHVlOiBjc3NWYXIgfTtcbiAgICB9XG5cbiAgICBjb25zdCBsZWdhY3kgPSBlbGVtZW50LnN0eWxlLmdyaWRUZW1wbGF0ZUNvbHVtbnM/LnRyaW0oKTtcbiAgICBpZiAobGVnYWN5KSB7XG4gICAgICAgIHJldHVybiB7IHByb3BlcnR5OiBHUklEX1RFTVBMQVRFX0xFR0FDWSwgdmFsdWU6IGxlZ2FjeSB9O1xuICAgIH1cblxuICAgIGNvbnN0IHN0eWxlQXR0ciA9IGVsZW1lbnQuZ2V0QXR0cmlidXRlKFwic3R5bGVcIikgfHwgXCJcIjtcbiAgICBjb25zdCBjc3NWYXJNYXRjaCA9IHN0eWxlQXR0ci5tYXRjaCgvLS13aWRnZXRzLWdyaWQtdGVtcGxhdGUtY29sdW1uczpcXHMqKFteO10rKS8pO1xuICAgIGlmIChjc3NWYXJNYXRjaCkge1xuICAgICAgICByZXR1cm4geyBwcm9wZXJ0eTogR1JJRF9URU1QTEFURV9WQVIsIHZhbHVlOiBjc3NWYXJNYXRjaFsxXS50cmltKCkgfTtcbiAgICB9XG5cbiAgICBjb25zdCBsZWdhY3lNYXRjaCA9IHN0eWxlQXR0ci5tYXRjaCgvKD86Xnw7KVxccypncmlkLXRlbXBsYXRlLWNvbHVtbnM6XFxzKihbXjtdKykvKTtcbiAgICBpZiAobGVnYWN5TWF0Y2gpIHtcbiAgICAgICAgcmV0dXJuIHsgcHJvcGVydHk6IEdSSURfVEVNUExBVEVfTEVHQUNZLCB2YWx1ZTogbGVnYWN5TWF0Y2hbMV0udHJpbSgpIH07XG4gICAgfVxuXG4gICAgcmV0dXJuIG51bGw7XG59O1xuXG5jb25zdCB3cml0ZUdyaWRUZW1wbGF0ZUNvbHVtbnMgPSAoZWxlbWVudCwgcHJvcGVydHksIHZhbHVlKSA9PiB7XG4gICAgaWYgKCFlbGVtZW50IHx8ICFwcm9wZXJ0eSB8fCAhdmFsdWUpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IG5vcm1hbGl6ZWQgPSB2YWx1ZS5yZXBsYWNlKC87JC8sIFwiXCIpLnRyaW0oKTtcblxuICAgIGlmIChwcm9wZXJ0eSA9PT0gR1JJRF9URU1QTEFURV9WQVIpIHtcbiAgICAgICAgZWxlbWVudC5zdHlsZS5zZXRQcm9wZXJ0eShHUklEX1RFTVBMQVRFX1ZBUiwgbm9ybWFsaXplZCk7XG4gICAgICAgIC8vIEF2b2lkIGxlZnRvdmVyIGxlZ2FjeSB3cml0ZXMgZnJvbSBvbGRlciB3aWRnZXQgdmVyc2lvbnMgZmlnaHRpbmcgc3ViZ3JpZCBsYXlvdXRcbiAgICAgICAgZWxlbWVudC5zdHlsZS5yZW1vdmVQcm9wZXJ0eShHUklEX1RFTVBMQVRFX0xFR0FDWSk7XG4gICAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBlbGVtZW50LnN0eWxlLnNldFByb3BlcnR5KEdSSURfVEVNUExBVEVfTEVHQUNZLCBub3JtYWxpemVkKTtcbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBSZXNwb25zaXZlRGF0YWdyaWRUd28oe1xuICAgIGJyZWFrcG9pbnRzLFxuICAgIGRhdGFHcmlkV2lkZ2V0LFxuICAgIERTLFxuICAgIGZvcmNlQXV0b0ZpbGwsXG4gICAga2VlcExhc3RCb29sZWFuLFxuICAgIFJlbmRlckNoZXZyb24sXG4gICAgLi4ucmVzdFxufSkge1xuICAgIGNvbnN0IHN0eWxlID0gcmVzdC5jbGFzcyB8fCBcIlwiO1xuICAgIGNvbnN0IGRhdGFncmlkV2lkZ2V0UmVmID0gdXNlUmVmKG51bGwpO1xuICAgIGNvbnN0IGRhdGFncmlkUm93c1JlZiA9IHVzZVJlZihbXSk7XG4gICAgY29uc3QgW3RhYmxlQ29udGVudCwgc2V0VGFibGVDb250ZW50XSA9IHVzZVN0YXRlKG51bGwpO1xuICAgIGNvbnN0IFtjYW5SZW5kZXIsIHNldENhblJlbmRlcl0gPSB1c2VTdGF0ZShmYWxzZSk7XG4gICAgY29uc3QgW3RlbXBsYXRlQ29sdW1ucywgc2V0VGVtcGxhdGVDb2x1bW5zXSA9IHVzZVN0YXRlKG51bGwpO1xuICAgIGNvbnN0IFtzY3JlZW5Nb2RlLCBzZXRTY3JlZW5Nb2RlXSA9IHVzZVN0YXRlKG51bGwpO1xuICAgIGNvbnN0IFttYXhDb2x1bW5zLCBzZXRNYXhDb2x1bW5zXSA9IHVzZVN0YXRlKDEwMCk7XG4gICAgY29uc3QgW3dpZGdldExvYWRlZCwgc2V0V2lkZ2V0TG9hZGVkXSA9IHVzZVN0YXRlKGZhbHNlKTtcbiAgICBjb25zdCBjb25maWcgPSB7XG4gICAgICAgIC8vIGF0dHJpYnV0ZXM6IHRydWUsXG4gICAgICAgIC8vIGF0dHJpYnV0ZU9sZFZhbHVlOiB0cnVlLFxuICAgICAgICBjaGlsZExpc3Q6IHRydWUsIC8vIFRoaXMgaXMgYSBtdXN0IGhhdmUgZm9yIHRoZSBvYnNlcnZlciB3aXRoIHN1YnRyZWVcbiAgICAgICAgc3VidHJlZTogdHJ1ZSAvLyBTZXQgdG8gdHJ1ZSBpZiBjaGFuZ2VzIG11c3QgYWxzbyBiZSBvYnNlcnZlZCBpbiBkZXNjZW5kYW50cy5cbiAgICB9O1xuXG4gICAgY29uc3Qgc2NyZWVuU2l6ZUNoZWNrID0gKCkgPT4ge1xuICAgICAgICBjb25zdCBicmVha3BvaW50c01hcCA9IGJyZWFrcG9pbnRzLnJlZHVjZSgobWFwLCBicmVha3BvaW50KSA9PiB7XG4gICAgICAgICAgICBtYXBbYnJlYWtwb2ludC5mb3JdID0gYnJlYWtwb2ludDtcbiAgICAgICAgICAgIHJldHVybiBtYXA7XG4gICAgICAgIH0sIHt9KTtcbiAgICAgICAgY29uc3QgeyBtb2JpbGUsIHRhYmxldCwgZGVza3RvcCB9ID0gYnJlYWtwb2ludHNNYXA7XG4gICAgICAgIGNvbnN0IHdpZHRoID0gd2luZG93LmlubmVyV2lkdGg7XG5cbiAgICAgICAgaWYgKG1vYmlsZSAhPT0gdW5kZWZpbmVkICYmIHdpZHRoIDw9IG1vYmlsZS52YWx1ZSkge1xuICAgICAgICAgICAgc2V0U2NyZWVuTW9kZShcIm1vYmlsZVwiKTtcbiAgICAgICAgICAgIHNldE1heENvbHVtbnMobW9iaWxlLmNvbHVtbnMpO1xuICAgICAgICB9IGVsc2UgaWYgKHRhYmxldCAhPT0gdW5kZWZpbmVkICYmIHdpZHRoIDw9IHRhYmxldC52YWx1ZSkge1xuICAgICAgICAgICAgc2V0U2NyZWVuTW9kZShcInRhYmxldFwiKTtcbiAgICAgICAgICAgIHNldE1heENvbHVtbnModGFibGV0LmNvbHVtbnMpO1xuICAgICAgICB9IGVsc2UgaWYgKGRlc2t0b3AgIT09IHVuZGVmaW5lZCAmJiB3aWR0aCA8PSBkZXNrdG9wLnZhbHVlKSB7XG4gICAgICAgICAgICBzZXRTY3JlZW5Nb2RlKFwiZGVza3RvcFwiKTtcbiAgICAgICAgICAgIHNldE1heENvbHVtbnMoZGVza3RvcC5jb2x1bW5zKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHNldFNjcmVlbk1vZGUoXCJsYXJnZS1kZXNrdG9wXCIpO1xuICAgICAgICAgICAgc2V0TWF4Q29sdW1ucygxMDApO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgY29uc3Qgc2V0R3JpZENvbHVtbnMgPSAoKSA9PiB7XG4gICAgICAgIGlmICghdGVtcGxhdGVDb2x1bW5zPy52YWx1ZSkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgY29sdW1uQXJyYXkgPSB0ZW1wbGF0ZUNvbHVtbnMudmFsdWUuc3BsaXQoLyAoPyFbXigpXSpcXCkpLyk7XG4gICAgICAgIGNvbnN0IG1heENvbHVtbkFycmF5ID0gY29sdW1uQXJyYXkuc2xpY2UoXG4gICAgICAgICAgICAwLFxuICAgICAgICAgICAgY29sdW1uQXJyYXkubGVuZ3RoIC0gKGNvbHVtbkFycmF5Lmxlbmd0aCAtIG1heENvbHVtbnMpICsgKGtlZXBMYXN0Qm9vbGVhbiA/IC0xIDogMClcbiAgICAgICAgKTtcblxuICAgICAgICBpZiAoa2VlcExhc3RCb29sZWFuKSB7XG4gICAgICAgICAgICBtYXhDb2x1bW5BcnJheS5wdXNoKFwiZml0LWNvbnRlbnQoMTAwJSlcIik7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoUmVuZGVyQ2hldnJvbiA9PT0gXCJyaWdodFwiKSB7XG4gICAgICAgICAgICBtYXhDb2x1bW5BcnJheS5wdXNoKFwiZml0LWNvbnRlbnQoMTAwJSlcIik7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBtYXhDb2x1bW5BcnJheS51bnNoaWZ0KFwiZml0LWNvbnRlbnQoMTAwJSlcIik7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoZm9yY2VBdXRvRmlsbCkge1xuICAgICAgICAgICAgbWF4Q29sdW1uQXJyYXkuc3BsaWNlKDIsIDEsIFwiMWZyXCIpO1xuICAgICAgICB9XG5cbiAgICAgICAgd3JpdGVHcmlkVGVtcGxhdGVDb2x1bW5zKHRhYmxlQ29udGVudCwgdGVtcGxhdGVDb2x1bW5zLnByb3BlcnR5LCBtYXhDb2x1bW5BcnJheS5qb2luKFwiIFwiKSk7XG4gICAgfVxuXG4gICAgY29uc3QgdG9nZ2xlVHJDb2xsYXBzZSA9IChldmVudCwgY2hldnJvbkJ0bikgPT4ge1xuICAgICAgICBjb25zdCBub3RDb2xsYXBzZWQgPSBbXG4gICAgICAgICAgICAuLi5kb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKFwiLnRyLXJlc3AtY29sbGFwc2libGU6bm90KC50ci1yZXNwLWNvbGxhcHNpYmxlLS1jb2xsYXBzZWQpXCIpXG4gICAgICAgIF07XG4gICAgICAgIGlmIChub3RDb2xsYXBzZWQubGVuZ3RoKSB7XG4gICAgICAgICAgICBub3RDb2xsYXBzZWQuZm9yRWFjaChjaGV2cm9uUm93ID0+IHtcbiAgICAgICAgICAgICAgICBjb25zdCByb3dCdG4gPSBjaGV2cm9uUm93LnBhcmVudEVsZW1lbnQucXVlcnlTZWxlY3RvcihcIi5idG4tdGQtcmVzcC1jb2xsYXBzZVwiKTtcbiAgICAgICAgICAgICAgICBpZiAocm93QnRuICE9PSBjaGV2cm9uQnRuKSB7XG4gICAgICAgICAgICAgICAgICAgIGNoZXZyb25Sb3cuY2xhc3NMaXN0LnRvZ2dsZShcInRyLXJlc3AtY29sbGFwc2libGUtLWNvbGxhcHNlZFwiKTtcbiAgICAgICAgICAgICAgICAgICAgY2hldnJvblJvdy5wYXJlbnRFbGVtZW50XG4gICAgICAgICAgICAgICAgICAgICAgICAucXVlcnlTZWxlY3RvcihcIi5idG4tdGQtcmVzcC1jb2xsYXBzZVwiKVxuICAgICAgICAgICAgICAgICAgICAgICAgLmNsYXNzTGlzdC50b2dnbGUoXCJidG4tdGQtcmVzcC1jb2xsYXBzZS0tYWN0aXZlXCIpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG5cbiAgICAgICAgY2hldnJvbkJ0bi5jbGFzc0xpc3QudG9nZ2xlKFwiYnRuLXRkLXJlc3AtY29sbGFwc2UtLWFjdGl2ZVwiKTtcbiAgICAgICAgZXZlbnQudGFyZ2V0XG4gICAgICAgICAgICAuY2xvc2VzdChcIi50clwiKVxuICAgICAgICAgICAgLnF1ZXJ5U2VsZWN0b3IoXCIudHItcmVzcC1jb2xsYXBzaWJsZVwiKVxuICAgICAgICAgICAgLmNsYXNzTGlzdC50b2dnbGUoXCJ0ci1yZXNwLWNvbGxhcHNpYmxlLS1jb2xsYXBzZWRcIik7XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgdGhlIGNvbHVtbiB0byBpbnNlcnQgdGhlIGNoZXZyb25cbiAgICBjb25zdCByZW5kZXJDaGV2cm9uID0gKHJvdykgPT4ge1xuICAgICAgICAvLyBDaGVjayBmaXJzdCBUSCBpZiB0aGVyZSBpcyBubyBjaGV2cm9uIHByZXNlbnRcbiAgICAgICAgaWYgKCFyb3cucXVlcnlTZWxlY3RvcihcIi50aC5jaGV2cm9uLXRoXCIpKSB7XG4gICAgICAgICAgICBjb25zdCBzZWxlY3RUSCA9XG4gICAgICAgICAgICAgICAgUmVuZGVyQ2hldnJvbiA9PT0gXCJsZWZ0XCJcbiAgICAgICAgICAgICAgICAgICAgPyByb3cucXVlcnlTZWxlY3RvcihcIi50aFwiKVxuICAgICAgICAgICAgICAgICAgICA6IHJvdy5xdWVyeVNlbGVjdG9yKGAudGg6bnRoLWNoaWxkKCR7bWF4Q29sdW1ucyArIDF9KWApO1xuICAgICAgICAgICAgY29uc3QgZXh0cmFUSCA9IGA8ZGl2IGNsYXNzPVwidGggY2hldnJvbi10aFwiIHJvbGU9XCJjb2x1bW5oZWFkZXJcIj48ZGl2IGNsYXNzPVwiY29sdW1uLWNvbnRhaW5lclwiPiZuYnNwOzwvZGl2PjwvZGl2PmA7XG4gICAgICAgICAgICBpZiAoc2VsZWN0VEggJiYgc2VsZWN0VEgucXVlcnlTZWxlY3RvcihcIi50ZC1jdXN0b20tY29udGVudFwiKSAmJiBSZW5kZXJDaGV2cm9uID09PSBcImxlZnRcIikge1xuICAgICAgICAgICAgICAgIHNlbGVjdFRILmluc2VydEFkamFjZW50SFRNTChcImFmdGVyZW5kXCIsIGV4dHJhVEgpO1xuICAgICAgICAgICAgfSBlbHNlIGlmIChzZWxlY3RUSCkge1xuICAgICAgICAgICAgICAgIHNlbGVjdFRILmluc2VydEFkamFjZW50SFRNTChcImJlZm9yZWJlZ2luXCIsIGV4dHJhVEgpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gQ2hlY2sgZmlyc3QgVEQgaWYgdGhlcmUgaXMgbm8gY2hldnJvbiBwcmVzZW50XG4gICAgICAgIGlmICghcm93LnF1ZXJ5U2VsZWN0b3IoXCIudGQuY2hldnJvbi10ZFwiKSkge1xuICAgICAgICAgICAgY29uc3Qgc2VsZWN0VEQgPVxuICAgICAgICAgICAgICAgIFJlbmRlckNoZXZyb24gPT09IFwibGVmdFwiXG4gICAgICAgICAgICAgICAgICAgID8gcm93LnF1ZXJ5U2VsZWN0b3IoXCIudGRcIilcbiAgICAgICAgICAgICAgICAgICAgOiByb3cucXVlcnlTZWxlY3RvcihgLnRkOm50aC1jaGlsZCgke21heENvbHVtbnMgKyAxfSlgKTtcbiAgICAgICAgICAgIGNvbnN0IGJvcmRlckNsYXNzID0gcm93LnF1ZXJ5U2VsZWN0b3IoXCIudGQtYm9yZGVyc1wiKSA/IFwidGQtYm9yZGVycyBcIiA6IFwiXCI7XG4gICAgICAgICAgICBjb25zdCBjbGlja2FibGVDbGFzcyA9IHJvdy5xdWVyeVNlbGVjdG9yKFwiLnRkLmNsaWNrYWJsZVwiKSA/IFwiY2xpY2thYmxlXCIgOiBcIlwiO1xuICAgICAgICAgICAgY29uc3QgZXh0cmFURCA9IGA8ZGl2IGNsYXNzPVwidGQgY2hldnJvbi10ZCBidG4tdGQtcmVzcC1jb2xsYXBzZSAke2JvcmRlckNsYXNzfSR7Y2xpY2thYmxlQ2xhc3N9XCIgcm9sZT1cImdyaWRjZWxsXCI+PGRpdiBjbGFzcz1cInRkLWN1c3RvbS1jb250ZW50XCI+PHN2ZyBoZWlnaHQ9XCIxNlwiIHdpZHRoPVwiMTZcIiB2aWV3Qm94PVwiMCAwIDE2IDE2XCIgeG1sbnM9XCJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2Z1wiIGZpbGw9XCJjdXJyZW50Q29sb3JcIj48cGF0aCBkPVwiTTguMDAwMDQgMTEuMTM2OUM4LjIxMDMzIDExLjEzNjkgOC4zODc0MSAxMS4wNTM5IDguNTQ3ODkgMTAuODkzNEwxMi40OTM1IDYuODUzNjhDMTIuNjIwOCA2LjcyMDg3IDEyLjY4NzIgNi41NjU5MiAxMi42ODcyIDYuMzc3NzdDMTIuNjg3MiA1Ljk5MDQgMTIuMzgyOSA1LjY4NjA0IDEyLjAwNjYgNS42ODYwNEMxMS44MjM5IDUuNjg2MDQgMTEuNjQ2OSA1Ljc2MzUxIDExLjUwODUgNS45MDE4Nkw4LjAwNTU3IDkuNTA0MzlMNC40OTE1OCA1LjkwMTg2QzQuMzU4NzYgNS43NjkwNCA0LjE4NzIyIDUuNjg2MDQgMy45OTM1MyA1LjY4NjA0QzMuNjE3MjMgNS42ODYwNCAzLjMxMjg3IDUuOTkwNCAzLjMxMjg3IDYuMzc3NzdDMy4zMTI4NyA2LjU2MDM4IDMuMzg0ODEgNi43MjA4NyAzLjUxMjA4IDYuODUzNjhMNy40NTc3MiAxMC44OTM0QzcuNjIzNzQgMTEuMDU5NCA3Ljc5NTI5IDExLjEzNjkgOC4wMDAwNCAxMS4xMzY5WlwiLz48L3N2Zz48L2Rpdj48L2Rpdj5gO1xuICAgICAgICAgICAgaWYgKHNlbGVjdFREICYmIHNlbGVjdFRELnF1ZXJ5U2VsZWN0b3IoXCIudGQtY3VzdG9tLWNvbnRlbnRcIikgJiYgUmVuZGVyQ2hldnJvbiA9PT0gXCJsZWZ0XCIpIHtcbiAgICAgICAgICAgICAgICBzZWxlY3RURC5pbnNlcnRBZGphY2VudEhUTUwoXCJhZnRlcmVuZFwiLCBleHRyYVREKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoc2VsZWN0VEQpIHtcbiAgICAgICAgICAgICAgICBzZWxlY3RURC5pbnNlcnRBZGphY2VudEhUTUwoXCJiZWZvcmViZWdpblwiLCBleHRyYVREKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHJlbmRlckNvbGxhcHNpYmxlRGl2ID0gKHJvdykgPT4ge1xuICAgICAgICBjb25zdCBjb2xsYXBzaWJsZURpdiA9IGA8ZGl2IGNsYXNzPVwidHItcmVzcC1jb2xsYXBzaWJsZSB0ci1yZXNwLWNvbGxhcHNpYmxlLS1jb2xsYXBzZWRcIj48L2Rpdj5gO1xuICAgICAgICBpZiAoIXJvdy5xdWVyeVNlbGVjdG9yKFwiLnRyLXJlc3AtY29sbGFwc2libGVcIikpIHtcbiAgICAgICAgICAgIHJvdy5pbnNlcnRBZGphY2VudEhUTUwoXCJiZWZvcmVlbmRcIiwgY29sbGFwc2libGVEaXYpO1xuICAgICAgICB9XG4gICAgfTtcblxuICAgIGNvbnN0IG1vdmVDb2x1bW5zSW5zaWRlQ29sbGFwc2libGVEaXYgPSAocm93KSA9PiB7XG4gICAgICAgIGNvbnN0IGVuZEluZGV4ID0ga2VlcExhc3RCb29sZWFuID8gLTEgOiAwO1xuICAgICAgICBjb25zdCBUSHMgPSBbLi4ucm93LnF1ZXJ5U2VsZWN0b3JBbGwoXCIudGhcIildO1xuXG4gICAgICAgIGlmIChUSHMubGVuZ3RoKSB7XG4gICAgICAgICAgICBjb25zdCBzdGFydEluZGV4ID0gVEhzLmxlbmd0aCAtIChUSHMubGVuZ3RoIC0gbWF4Q29sdW1ucykgKyAoa2VlcExhc3RCb29sZWFuID8gLTEgOiAwKTtcblxuICAgICAgICAgICAgaWYgKGtlZXBMYXN0Qm9vbGVhbikge1xuICAgICAgICAgICAgICAgIFRIcy5zbGljZShzdGFydEluZGV4LCBlbmRJbmRleCkuZm9yRWFjaChUSCA9PiB7XG4gICAgICAgICAgICAgICAgICAgIFRILmNsYXNzTGlzdC5hZGQoXCJoaWRkZW5cIik7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIFRIcy5zbGljZShzdGFydEluZGV4KS5mb3JFYWNoKFRIID0+IHtcbiAgICAgICAgICAgICAgICAgICAgVEguY2xhc3NMaXN0LmFkZChcImhpZGRlblwiKTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IFREcyA9IFsuLi5yb3cucXVlcnlTZWxlY3RvckFsbChcIi50ZFwiKV07XG4gICAgICAgIGlmIChURHMubGVuZ3RoKSB7XG4gICAgICAgICAgICBjb25zdCBzdGFydEluZGV4ID0gVERzLmxlbmd0aCAtIChURHMubGVuZ3RoIC0gbWF4Q29sdW1ucykgKyAoa2VlcExhc3RCb29sZWFuID8gLTEgOiAwKTtcblxuICAgICAgICAgICAgaWYgKGtlZXBMYXN0Qm9vbGVhbikge1xuICAgICAgICAgICAgICAgIFREcy5zbGljZShzdGFydEluZGV4LCBlbmRJbmRleCkuZm9yRWFjaCgoVEQsIGluZGV4KSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIFRELmNsYXNzTGlzdC5hZGQoXCJoaWRkZW5cIik7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGhlYWRlcnMgPSBbXG4gICAgICAgICAgICAgICAgICAgICAgICAuLi5kYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LnF1ZXJ5U2VsZWN0b3JBbGwoXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgJy53aWRnZXQtZGF0YWdyaWQgLnRyW3JvbGU9XCJyb3dcIl06Zmlyc3QtY2hpbGQgLnRoLmhpZGRlbidcbiAgICAgICAgICAgICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgICAgICAgXTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgY29sbGFwc2libGUgPSByb3cucXVlcnlTZWxlY3RvcihcIi50ci1yZXNwLWNvbGxhcHNpYmxlXCIpO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBjb2xsYXBzaWJsZUNvbnRlbnQgPSBgPGRpdiBjbGFzcz1cInRyLXJlc3AtY29sbGFwc2libGVfX2l0ZW1cIj5cbiAgICAgICAgICAgICAgICAgICAgICAgIDxwIGNsYXNzPVwidGQtdGV4dCB0ZXh0LWJvbGQgbm9tYXJnaW5cIj4ke2hlYWRlcnNbaW5kZXhdPy5xdWVyeVNlbGVjdG9yKFwic3BhblwiKS5pbm5lckhUTUx9PC9wPlxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGQtdGV4dFwiPiR7VEQucXVlcnlTZWxlY3RvcihcInNwYW5cIik/LmlubmVySFRNTH08L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgICAgICA8L2Rpdj5gO1xuICAgICAgICAgICAgICAgICAgICBjb2xsYXBzaWJsZS5pbnNlcnRBZGphY2VudEhUTUwoXCJiZWZvcmVlbmRcIiwgY29sbGFwc2libGVDb250ZW50KTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgVERzLnNsaWNlKHN0YXJ0SW5kZXgpLmZvckVhY2goKFRELCBpbmRleCkgPT4ge1xuICAgICAgICAgICAgICAgICAgICBURC5jbGFzc0xpc3QuYWRkKFwiaGlkZGVuXCIpO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBoZWFkZXJzID0gW1xuICAgICAgICAgICAgICAgICAgICAgICAgLi4uZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudC5xdWVyeVNlbGVjdG9yQWxsKFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICcud2lkZ2V0LWRhdGFncmlkIC50cltyb2xlPVwicm93XCJdOmZpcnN0LWNoaWxkIC50aC5oaWRkZW4nXG4gICAgICAgICAgICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgICAgICAgIF07XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGNvbGxhcHNpYmxlID0gcm93LnF1ZXJ5U2VsZWN0b3IoXCIudHItcmVzcC1jb2xsYXBzaWJsZVwiKTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgY29sbGFwc2libGVDb250ZW50ID0gYDxkaXYgY2xhc3M9XCJ0ci1yZXNwLWNvbGxhcHNpYmxlX19pdGVtXCI+XG4gICAgICAgICAgICAgICAgICAgIDxwIGNsYXNzPVwidGQtdGV4dCB0ZXh0LWJvbGQgbm9tYXJnaW5cIj4ke2hlYWRlcnNbaW5kZXhdPy5xdWVyeVNlbGVjdG9yKFwic3BhblwiKS5pbm5lckhUTUx9PC9wPlxuICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0ZC10ZXh0XCI+JHtURC5xdWVyeVNlbGVjdG9yKFwic3BhblwiKT8uaW5uZXJIVE1MfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgPC9kaXY+YDtcbiAgICAgICAgICAgICAgICAgICAgY29sbGFwc2libGUuaW5zZXJ0QWRqYWNlbnRIVE1MKFwiYmVmb3JlZW5kXCIsIGNvbGxhcHNpYmxlQ29udGVudCk7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCByZW5kZXJFbGVtZW50cyA9ICgpID0+IHtcbiAgICAgICAgLy8gUHJvY2VzcyBlYWNoIHJvd1xuICAgICAgICBkYXRhZ3JpZFJvd3NSZWYuY3VycmVudC5mb3JFYWNoKHJvdyA9PiB7XG4gICAgICAgICAgICByZW5kZXJDb2xsYXBzaWJsZURpdihyb3cpO1xuICAgICAgICAgICAgbW92ZUNvbHVtbnNJbnNpZGVDb2xsYXBzaWJsZURpdihyb3cpO1xuICAgICAgICAgICAgcmVuZGVyQ2hldnJvbihyb3cpO1xuICAgICAgICB9KTtcblxuICAgICAgICBjb25zdCBjaGV2cm9uQnRucyA9IFsuLi5kYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LnF1ZXJ5U2VsZWN0b3JBbGwoXCIuYnRuLXRkLXJlc3AtY29sbGFwc2VcIildO1xuICAgICAgICBjaGV2cm9uQnRucy5mb3JFYWNoKGNoZXZyb25CdG4gPT5cbiAgICAgICAgICAgIGNoZXZyb25CdG4uYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsIGV2ZW50ID0+IHRvZ2dsZVRyQ29sbGFwc2UoZXZlbnQsIGNoZXZyb25CdG4pKVxuICAgICAgICApO1xuICAgIH1cblxuICAgIGNvbnN0IHJlc2V0Q29sbGFwc2libGVzID0gKCkgPT4ge1xuICAgICAgICBjb25zdCBhbGxDb2xsYXBzaWJsZXMgPSBbLi4uKGRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQ/LnF1ZXJ5U2VsZWN0b3JBbGwoXCIudHItcmVzcC1jb2xsYXBzaWJsZVwiKSB8fCBbXSldO1xuICAgICAgICBhbGxDb2xsYXBzaWJsZXMuZm9yRWFjaChjb2xsYXBzaWJsZSA9PiBjb2xsYXBzaWJsZS5yZW1vdmUoKSk7XG4gICAgfVxuXG4gICAgY29uc3QgcmVzZXRIaWRkZW5Db2x1bW5zID0gKCkgPT4ge1xuICAgICAgICBjb25zdCBoaWRkZW5Db2x1bW5zID0gWy4uLmRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQ/LnF1ZXJ5U2VsZWN0b3JBbGwoXCIudGguaGlkZGVuLCAudGQuaGlkZGVuXCIpXTtcbiAgICAgICAgaGlkZGVuQ29sdW1ucy5mb3JFYWNoKGhpZGRlbkNvbHVtbiA9PiBoaWRkZW5Db2x1bW4uY2xhc3NMaXN0LnJlbW92ZShcImhpZGRlblwiKSk7XG4gICAgfVxuXG4gICAgY29uc3QgcmVzZXRDaGV2cm9ucyA9ICgpID0+IHtcbiAgICAgICAgY29uc3Qgcm93cyA9IFsuLi5kYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJy50cltyb2xlPVwicm93XCJdJyldO1xuICAgICAgICByb3dzLmZvckVhY2gocm93ID0+IHtcbiAgICAgICAgICAgIHJvdy5xdWVyeVNlbGVjdG9yKFwiLnRoLmNoZXZyb24tdGhcIik/LnJlbW92ZSgpO1xuICAgICAgICAgICAgcm93LnF1ZXJ5U2VsZWN0b3IoXCIudGQuY2hldnJvbi10ZFwiKT8ucmVtb3ZlKCk7XG4gICAgICAgIH0pO1xuICAgIH1cblxuICAgIGNvbnN0IG9uU29ydCA9ICgpID0+IHtcbiAgICAgICAgc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgICAgICByZXNldENvbGxhcHNpYmxlcygpO1xuICAgICAgICAgICAgcmVzZXRIaWRkZW5Db2x1bW5zKCk7XG4gICAgICAgICAgICByZXNldENoZXZyb25zKCk7XG4gICAgICAgICAgICByZW5kZXJFbGVtZW50cygpO1xuICAgICAgICB9LCAxMDApO1xuICAgIH1cblxuICAgIHVzZUVmZmVjdCgoKSA9PiB7XG4gICAgICAgIGlmIChjYW5SZW5kZXIgJiYgc2NyZWVuTW9kZSAmJiBkYXRhZ3JpZFJvd3NSZWYuY3VycmVudC5sZW5ndGgpIHtcbiAgICAgICAgICAgIGNvbnN0IGhlYWRlcnMgPSBbLi4uZGF0YWdyaWRSb3dzUmVmLmN1cnJlbnRbMF0ucXVlcnlTZWxlY3RvckFsbChcIi50aFwiKV07XG5cbiAgICAgICAgICAgIC8vIEZvciBkZXNrdG9wIGxlYXZlIC8gcmVzdG9yZSBkZWZhdWx0LiBGb3Igb3RoZXIgc2l0dWF0aW9ucyB1cGRhdGUgdG8gbW9iaWxlIC8gdGFibGV0IGNvbHVtbnNcbiAgICAgICAgICAgIGlmIChzY3JlZW5Nb2RlID09PSBcImxhcmdlLWRlc2t0b3BcIikge1xuICAgICAgICAgICAgICAgIGlmICh0YWJsZUNvbnRlbnQgJiYgdGVtcGxhdGVDb2x1bW5zKSB7XG4gICAgICAgICAgICAgICAgICAgIHdyaXRlR3JpZFRlbXBsYXRlQ29sdW1ucyh0YWJsZUNvbnRlbnQsIHRlbXBsYXRlQ29sdW1ucy5wcm9wZXJ0eSwgdGVtcGxhdGVDb2x1bW5zLnZhbHVlKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRDb2xsYXBzaWJsZXMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRIaWRkZW5Db2x1bW5zKCk7XG4gICAgICAgICAgICAgICAgICAgIHJlc2V0Q2hldnJvbnMoKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIGlmICh0YWJsZUNvbnRlbnQpIHtcbiAgICAgICAgICAgICAgICAgICAgc2V0R3JpZENvbHVtbnMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRDb2xsYXBzaWJsZXMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRIaWRkZW5Db2x1bW5zKCk7XG4gICAgICAgICAgICAgICAgICAgIHJlc2V0Q2hldnJvbnMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVuZGVyRWxlbWVudHMoKTtcbiAgICAgICAgICAgICAgICAgICAgaGVhZGVycy5mb3JFYWNoKGhlYWRlciA9PiBoZWFkZXIuYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsIG9uU29ydCkpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIERldGVjdCBhIGNoYW5nZSBpbiBEYXRhIGdyaWQgMiBhZnRlciB0aGUgaW5pdGlhbCByZW5kZXJpbmcgb2YgZXZlcnl0aGluZ1xuICAgICAgICBjb25zdCBvYnNlcnZlciA9IG5ldyBNdXRhdGlvbk9ic2VydmVyKCgpID0+IHtcbiAgICAgICAgICAgIG9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICAgICAgICAgIGlmIChkYXRhZ3JpZFJvd3NSZWYuY3VycmVudCAhPT0gZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudC5xdWVyeVNlbGVjdG9yQWxsKFwiLnRyW3JvbGU9cm93XVwiKSkge1xuICAgICAgICAgICAgICAgIGRhdGFncmlkUm93c1JlZi5jdXJyZW50ID0gWy4uLmRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQucXVlcnlTZWxlY3RvckFsbChcIi50cltyb2xlPXJvd11cIildO1xuICAgICAgICAgICAgICAgIGlmIChzY3JlZW5Nb2RlICE9PSBcImxhcmdlLWRlc2t0b3BcIikge1xuICAgICAgICAgICAgICAgICAgICByZXNldENvbGxhcHNpYmxlcygpO1xuICAgICAgICAgICAgICAgICAgICByZXNldEhpZGRlbkNvbHVtbnMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRDaGV2cm9ucygpO1xuICAgICAgICAgICAgICAgICAgICByZW5kZXJFbGVtZW50cygpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgb2JzZXJ2ZXIub2JzZXJ2ZShkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LCBjb25maWcpO1xuICAgICAgICB9KTtcblxuICAgICAgICBpZiAoZGF0YWdyaWRXaWRnZXRSZWYgJiYgZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudCkge1xuICAgICAgICAgICAgb2JzZXJ2ZXIub2JzZXJ2ZShkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LCBjb25maWcpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuICgpID0+IG9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICB9KTtcblxuICAgIHVzZUVmZmVjdCgoKSA9PiB7XG4gICAgICAgIGlmIChEUyAmJiBEUy5zdGF0dXMgPT09IFwiYXZhaWxhYmxlXCIgJiYgd2lkZ2V0TG9hZGVkID09PSB0cnVlKSB7XG4gICAgICAgICAgICBpZiAoZGF0YWdyaWRSb3dzUmVmLmN1cnJlbnQgIT09IGRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQucXVlcnlTZWxlY3RvckFsbChcIi50cltyb2xlPXJvd11cIikpIHtcbiAgICAgICAgICAgICAgICBkYXRhZ3JpZFJvd3NSZWYuY3VycmVudCA9IFsuLi5kYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LnF1ZXJ5U2VsZWN0b3JBbGwoXCIudHJbcm9sZT1yb3ddXCIpXTtcbiAgICAgICAgICAgICAgICBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKHNjcmVlbk1vZGUgIT09IFwibGFyZ2UtZGVza3RvcFwiKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXNldENvbGxhcHNpYmxlcygpO1xuICAgICAgICAgICAgICAgICAgICAgICAgcmVzZXRIaWRkZW5Db2x1bW5zKCk7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXNldENoZXZyb25zKCk7XG4gICAgICAgICAgICAgICAgICAgICAgICByZW5kZXJFbGVtZW50cygpO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfSwgMjAwKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH0pO1xuXG4gICAgdXNlRWZmZWN0KCgpID0+IHtcbiAgICAgICAgY29uc3Qgb2JzZXJ2ZXIgPSBuZXcgTXV0YXRpb25PYnNlcnZlcigoKSA9PiB7XG4gICAgICAgICAgICBvYnNlcnZlci5kaXNjb25uZWN0KCk7XG4gICAgICAgICAgICBpZiAoZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudCkge1xuICAgICAgICAgICAgICAgIHNldFRhYmxlQ29udGVudChcbiAgICAgICAgICAgICAgICAgICAgZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudC5xdWVyeVNlbGVjdG9yKFwiLndpZGdldC1kYXRhZ3JpZCAud2lkZ2V0LWRhdGFncmlkLWdyaWQudGFibGVcIilcbiAgICAgICAgICAgICAgICApO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgb2JzZXJ2ZXIub2JzZXJ2ZShkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LCBjb25maWcpO1xuICAgICAgICB9KTtcblxuICAgICAgICBpZiAoZGF0YWdyaWRXaWRnZXRSZWYgJiYgZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudCkge1xuICAgICAgICAgICAgb2JzZXJ2ZXIub2JzZXJ2ZShkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LCBjb25maWcpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuICgpID0+IG9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICB9LCBbXSk7XG5cbiAgICB1c2VFZmZlY3QoKCkgPT4ge1xuICAgICAgICBpZiAodGFibGVDb250ZW50KSB7XG4gICAgICAgICAgICBzZXRUZW1wbGF0ZUNvbHVtbnMocmVhZEdyaWRUZW1wbGF0ZUNvbHVtbnModGFibGVDb250ZW50KSk7XG4gICAgICAgICAgICBzY3JlZW5TaXplQ2hlY2soKTtcbiAgICAgICAgICAgIHNldENhblJlbmRlcih0cnVlKTtcbiAgICAgICAgfVxuICAgIH0sIFt0YWJsZUNvbnRlbnRdKTtcblxuICAgIHVzZUVmZmVjdCgoKSA9PiB7XG4gICAgICAgIGlmIChjYW5SZW5kZXIpIHtcbiAgICAgICAgICAgIHNjcmVlblNpemVDaGVjaygpO1xuICAgICAgICAgICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoXCJyZXNpemVcIiwgc2NyZWVuU2l6ZUNoZWNrKTtcbiAgICAgICAgICAgIHNldFdpZGdldExvYWRlZCh0cnVlKTtcbiAgICAgICAgICAgIHJldHVybiAoKSA9PiB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcihcInJlc2l6ZVwiLCBzY3JlZW5TaXplQ2hlY2spO1xuICAgICAgICB9XG4gICAgfSwgW2NhblJlbmRlcl0pO1xuXG4gICAgcmV0dXJuIChcbiAgICAgICAgPGRpdiBjbGFzc05hbWU9e2ByZXNwb25zaXZlLWRhdGFncmlkICR7c3R5bGV9YH0gcmVmPXtkYXRhZ3JpZFdpZGdldFJlZn0+XG4gICAgICAgICAgICB7ZGF0YUdyaWRXaWRnZXR9XG4gICAgICAgIDwvZGl2PlxuICAgICk7XG59XG4iXSwibmFtZXMiOlsiR1JJRF9URU1QTEFURV9WQVIiLCJHUklEX1RFTVBMQVRFX0xFR0FDWSIsInJlYWRHcmlkVGVtcGxhdGVDb2x1bW5zIiwiZWxlbWVudCIsImNzc1ZhciIsInN0eWxlIiwiZ2V0UHJvcGVydHlWYWx1ZSIsInRyaW0iLCJwcm9wZXJ0eSIsInZhbHVlIiwibGVnYWN5IiwiZ3JpZFRlbXBsYXRlQ29sdW1ucyIsInN0eWxlQXR0ciIsImdldEF0dHJpYnV0ZSIsImNzc1Zhck1hdGNoIiwibWF0Y2giLCJsZWdhY3lNYXRjaCIsIndyaXRlR3JpZFRlbXBsYXRlQ29sdW1ucyIsIm5vcm1hbGl6ZWQiLCJyZXBsYWNlIiwic2V0UHJvcGVydHkiLCJyZW1vdmVQcm9wZXJ0eSIsIlJlc3BvbnNpdmVEYXRhZ3JpZFR3byIsImJyZWFrcG9pbnRzIiwiZGF0YUdyaWRXaWRnZXQiLCJEUyIsImZvcmNlQXV0b0ZpbGwiLCJrZWVwTGFzdEJvb2xlYW4iLCJSZW5kZXJDaGV2cm9uIiwicmVzdCIsImNsYXNzIiwiZGF0YWdyaWRXaWRnZXRSZWYiLCJ1c2VSZWYiLCJkYXRhZ3JpZFJvd3NSZWYiLCJ0YWJsZUNvbnRlbnQiLCJzZXRUYWJsZUNvbnRlbnQiLCJ1c2VTdGF0ZSIsImNhblJlbmRlciIsInNldENhblJlbmRlciIsInRlbXBsYXRlQ29sdW1ucyIsInNldFRlbXBsYXRlQ29sdW1ucyIsInNjcmVlbk1vZGUiLCJzZXRTY3JlZW5Nb2RlIiwibWF4Q29sdW1ucyIsInNldE1heENvbHVtbnMiLCJ3aWRnZXRMb2FkZWQiLCJzZXRXaWRnZXRMb2FkZWQiLCJjb25maWciLCJjaGlsZExpc3QiLCJzdWJ0cmVlIiwic2NyZWVuU2l6ZUNoZWNrIiwiYnJlYWtwb2ludHNNYXAiLCJyZWR1Y2UiLCJtYXAiLCJicmVha3BvaW50IiwiZm9yIiwibW9iaWxlIiwidGFibGV0IiwiZGVza3RvcCIsIndpZHRoIiwid2luZG93IiwiaW5uZXJXaWR0aCIsInVuZGVmaW5lZCIsImNvbHVtbnMiLCJzZXRHcmlkQ29sdW1ucyIsImNvbHVtbkFycmF5Iiwic3BsaXQiLCJtYXhDb2x1bW5BcnJheSIsInNsaWNlIiwibGVuZ3RoIiwicHVzaCIsInVuc2hpZnQiLCJzcGxpY2UiLCJqb2luIiwidG9nZ2xlVHJDb2xsYXBzZSIsImV2ZW50IiwiY2hldnJvbkJ0biIsIm5vdENvbGxhcHNlZCIsImRvY3VtZW50IiwicXVlcnlTZWxlY3RvckFsbCIsImZvckVhY2giLCJjaGV2cm9uUm93Iiwicm93QnRuIiwicGFyZW50RWxlbWVudCIsInF1ZXJ5U2VsZWN0b3IiLCJjbGFzc0xpc3QiLCJ0b2dnbGUiLCJ0YXJnZXQiLCJjbG9zZXN0IiwicmVuZGVyQ2hldnJvbiIsInJvdyIsInNlbGVjdFRIIiwiZXh0cmFUSCIsImluc2VydEFkamFjZW50SFRNTCIsInNlbGVjdFREIiwiYm9yZGVyQ2xhc3MiLCJjbGlja2FibGVDbGFzcyIsImV4dHJhVEQiLCJyZW5kZXJDb2xsYXBzaWJsZURpdiIsImNvbGxhcHNpYmxlRGl2IiwibW92ZUNvbHVtbnNJbnNpZGVDb2xsYXBzaWJsZURpdiIsImVuZEluZGV4IiwiVEhzIiwic3RhcnRJbmRleCIsIlRIIiwiYWRkIiwiVERzIiwiVEQiLCJpbmRleCIsImhlYWRlcnMiLCJjdXJyZW50IiwiY29sbGFwc2libGUiLCJjb2xsYXBzaWJsZUNvbnRlbnQiLCJpbm5lckhUTUwiLCJyZW5kZXJFbGVtZW50cyIsImNoZXZyb25CdG5zIiwiYWRkRXZlbnRMaXN0ZW5lciIsInJlc2V0Q29sbGFwc2libGVzIiwiYWxsQ29sbGFwc2libGVzIiwicmVtb3ZlIiwicmVzZXRIaWRkZW5Db2x1bW5zIiwiaGlkZGVuQ29sdW1ucyIsImhpZGRlbkNvbHVtbiIsInJlc2V0Q2hldnJvbnMiLCJyb3dzIiwib25Tb3J0Iiwic2V0VGltZW91dCIsInVzZUVmZmVjdCIsImhlYWRlciIsIm9ic2VydmVyIiwiTXV0YXRpb25PYnNlcnZlciIsImRpc2Nvbm5lY3QiLCJvYnNlcnZlIiwic3RhdHVzIiwicmVtb3ZlRXZlbnRMaXN0ZW5lciIsIl9qc3giLCJjbGFzc05hbWUiLCJyZWYiLCJjaGlsZHJlbiJdLCJtYXBwaW5ncyI6Ijs7O0FBR0EsTUFBTUEsaUJBQWlCLEdBQUcsaUNBQWlDO0FBQzNELE1BQU1DLG9CQUFvQixHQUFHLHVCQUF1QjtBQUVwRCxNQUFNQyx1QkFBdUIsR0FBR0MsT0FBTyxJQUFJO0VBQ3ZDLElBQUksQ0FBQ0EsT0FBTyxFQUFFO0FBQ1YsSUFBQSxPQUFPLElBQUk7QUFDZixFQUFBO0FBRUEsRUFBQSxNQUFNQyxNQUFNLEdBQUdELE9BQU8sQ0FBQ0UsS0FBSyxDQUFDQyxnQkFBZ0IsQ0FBQ04saUJBQWlCLENBQUMsQ0FBQ08sSUFBSSxFQUFFO0FBQ3ZFLEVBQUEsSUFBSUgsTUFBTSxFQUFFO0lBQ1IsT0FBTztBQUFFSSxNQUFBQSxRQUFRLEVBQUVSLGlCQUFpQjtBQUFFUyxNQUFBQSxLQUFLLEVBQUVMO0tBQVE7QUFDekQsRUFBQTtFQUVBLE1BQU1NLE1BQU0sR0FBR1AsT0FBTyxDQUFDRSxLQUFLLENBQUNNLG1CQUFtQixFQUFFSixJQUFJLEVBQUU7QUFDeEQsRUFBQSxJQUFJRyxNQUFNLEVBQUU7SUFDUixPQUFPO0FBQUVGLE1BQUFBLFFBQVEsRUFBRVAsb0JBQW9CO0FBQUVRLE1BQUFBLEtBQUssRUFBRUM7S0FBUTtBQUM1RCxFQUFBO0VBRUEsTUFBTUUsU0FBUyxHQUFHVCxPQUFPLENBQUNVLFlBQVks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
