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
  const insertChevronCell = (row, selector, extraHtml) => {
    if (row.querySelector(`${selector}.chevron-th, ${selector}.chevron-td`)) {
      return;
    }
    const firstCell = row.querySelector(selector);
    if (!firstCell) {
      return;
    }
    if (RenderChevron === "left") {
      row.insertAdjacentHTML("afterbegin", extraHtml);
      return;
    }
    const selectCell = row.querySelector(`${selector}:nth-child(${maxColumns + 1})`);
    selectCell?.insertAdjacentHTML("beforebegin", extraHtml);
  };
  const renderChevron = row => {
    const extraTH = `<div class="th chevron-th" role="columnheader"><div class="column-container">&nbsp;</div></div>`;
    insertChevronCell(row, ".th", extraTH);
    const borderClass = row.querySelector(".td-borders") ? "td-borders " : "";
    const clickableClass = row.querySelector(".td.clickable") ? "clickable" : "";
    const extraTD = `<div class="td chevron-td btn-td-resp-collapse ${borderClass}${clickableClass}" role="gridcell"><div class="td-custom-content"><svg height="16" width="16" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" fill="currentColor"><path d="M8.00004 11.1369C8.21033 11.1369 8.38741 11.0539 8.54789 10.8934L12.4935 6.85368C12.6208 6.72087 12.6872 6.56592 12.6872 6.37777C12.6872 5.9904 12.3829 5.68604 12.0066 5.68604C11.8239 5.68604 11.6469 5.76351 11.5085 5.90186L8.00557 9.50439L4.49158 5.90186C4.35876 5.76904 4.18722 5.68604 3.99353 5.68604C3.61723 5.68604 3.31287 5.9904 3.31287 6.37777C3.31287 6.56038 3.38481 6.72087 3.51208 6.85368L7.45772 10.8934C7.62374 11.0594 7.79529 11.1369 8.00004 11.1369Z"/></svg></div></div>`;
    insertChevronCell(row, ".td", extraTD);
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
//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiUmVzcG9uc2l2ZURhdGFncmlkVHdvLm1qcyIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vc3JjL1Jlc3BvbnNpdmVEYXRhZ3JpZFR3by5qc3giXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IFwiLi91aS9SZXNwb25zaXZlRGF0YWdyaWRUd28uY3NzXCI7XG5pbXBvcnQgeyB1c2VFZmZlY3QsIHVzZVJlZiwgdXNlU3RhdGUgfSBmcm9tIFwicmVhY3RcIjtcblxuY29uc3QgR1JJRF9URU1QTEFURV9WQVIgPSBcIi0td2lkZ2V0cy1ncmlkLXRlbXBsYXRlLWNvbHVtbnNcIjtcbmNvbnN0IEdSSURfVEVNUExBVEVfTEVHQUNZID0gXCJncmlkLXRlbXBsYXRlLWNvbHVtbnNcIjtcblxuY29uc3QgcmVhZEdyaWRUZW1wbGF0ZUNvbHVtbnMgPSBlbGVtZW50ID0+IHtcbiAgICBpZiAoIWVsZW1lbnQpIHtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuXG4gICAgY29uc3QgY3NzVmFyID0gZWxlbWVudC5zdHlsZS5nZXRQcm9wZXJ0eVZhbHVlKEdSSURfVEVNUExBVEVfVkFSKS50cmltKCk7XG4gICAgaWYgKGNzc1Zhcikge1xuICAgICAgICByZXR1cm4geyBwcm9wZXJ0eTogR1JJRF9URU1QTEFURV9WQVIsIHZhbHVlOiBjc3NWYXIgfTtcbiAgICB9XG5cbiAgICBjb25zdCBsZWdhY3kgPSBlbGVtZW50LnN0eWxlLmdyaWRUZW1wbGF0ZUNvbHVtbnM/LnRyaW0oKTtcbiAgICBpZiAobGVnYWN5KSB7XG4gICAgICAgIHJldHVybiB7IHByb3BlcnR5OiBHUklEX1RFTVBMQVRFX0xFR0FDWSwgdmFsdWU6IGxlZ2FjeSB9O1xuICAgIH1cblxuICAgIGNvbnN0IHN0eWxlQXR0ciA9IGVsZW1lbnQuZ2V0QXR0cmlidXRlKFwic3R5bGVcIikgfHwgXCJcIjtcbiAgICBjb25zdCBjc3NWYXJNYXRjaCA9IHN0eWxlQXR0ci5tYXRjaCgvLS13aWRnZXRzLWdyaWQtdGVtcGxhdGUtY29sdW1uczpcXHMqKFteO10rKS8pO1xuICAgIGlmIChjc3NWYXJNYXRjaCkge1xuICAgICAgICByZXR1cm4geyBwcm9wZXJ0eTogR1JJRF9URU1QTEFURV9WQVIsIHZhbHVlOiBjc3NWYXJNYXRjaFsxXS50cmltKCkgfTtcbiAgICB9XG5cbiAgICBjb25zdCBsZWdhY3lNYXRjaCA9IHN0eWxlQXR0ci5tYXRjaCgvKD86Xnw7KVxccypncmlkLXRlbXBsYXRlLWNvbHVtbnM6XFxzKihbXjtdKykvKTtcbiAgICBpZiAobGVnYWN5TWF0Y2gpIHtcbiAgICAgICAgcmV0dXJuIHsgcHJvcGVydHk6IEdSSURfVEVNUExBVEVfTEVHQUNZLCB2YWx1ZTogbGVnYWN5TWF0Y2hbMV0udHJpbSgpIH07XG4gICAgfVxuXG4gICAgcmV0dXJuIG51bGw7XG59O1xuXG5jb25zdCB3cml0ZUdyaWRUZW1wbGF0ZUNvbHVtbnMgPSAoZWxlbWVudCwgcHJvcGVydHksIHZhbHVlKSA9PiB7XG4gICAgaWYgKCFlbGVtZW50IHx8ICFwcm9wZXJ0eSB8fCAhdmFsdWUpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IG5vcm1hbGl6ZWQgPSB2YWx1ZS5yZXBsYWNlKC87JC8sIFwiXCIpLnRyaW0oKTtcblxuICAgIGlmIChwcm9wZXJ0eSA9PT0gR1JJRF9URU1QTEFURV9WQVIpIHtcbiAgICAgICAgZWxlbWVudC5zdHlsZS5zZXRQcm9wZXJ0eShHUklEX1RFTVBMQVRFX1ZBUiwgbm9ybWFsaXplZCk7XG4gICAgICAgIC8vIEF2b2lkIGxlZnRvdmVyIGxlZ2FjeSB3cml0ZXMgZnJvbSBvbGRlciB3aWRnZXQgdmVyc2lvbnMgZmlnaHRpbmcgc3ViZ3JpZCBsYXlvdXRcbiAgICAgICAgZWxlbWVudC5zdHlsZS5yZW1vdmVQcm9wZXJ0eShHUklEX1RFTVBMQVRFX0xFR0FDWSk7XG4gICAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBlbGVtZW50LnN0eWxlLnNldFByb3BlcnR5KEdSSURfVEVNUExBVEVfTEVHQUNZLCBub3JtYWxpemVkKTtcbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBSZXNwb25zaXZlRGF0YWdyaWRUd28oe1xuICAgIGJyZWFrcG9pbnRzLFxuICAgIGRhdGFHcmlkV2lkZ2V0LFxuICAgIERTLFxuICAgIGZvcmNlQXV0b0ZpbGwsXG4gICAga2VlcExhc3RCb29sZWFuLFxuICAgIFJlbmRlckNoZXZyb24sXG4gICAgLi4ucmVzdFxufSkge1xuICAgIGNvbnN0IHN0eWxlID0gcmVzdC5jbGFzcyB8fCBcIlwiO1xuICAgIGNvbnN0IGRhdGFncmlkV2lkZ2V0UmVmID0gdXNlUmVmKG51bGwpO1xuICAgIGNvbnN0IGRhdGFncmlkUm93c1JlZiA9IHVzZVJlZihbXSk7XG4gICAgY29uc3QgW3RhYmxlQ29udGVudCwgc2V0VGFibGVDb250ZW50XSA9IHVzZVN0YXRlKG51bGwpO1xuICAgIGNvbnN0IFtjYW5SZW5kZXIsIHNldENhblJlbmRlcl0gPSB1c2VTdGF0ZShmYWxzZSk7XG4gICAgY29uc3QgW3RlbXBsYXRlQ29sdW1ucywgc2V0VGVtcGxhdGVDb2x1bW5zXSA9IHVzZVN0YXRlKG51bGwpO1xuICAgIGNvbnN0IFtzY3JlZW5Nb2RlLCBzZXRTY3JlZW5Nb2RlXSA9IHVzZVN0YXRlKG51bGwpO1xuICAgIGNvbnN0IFttYXhDb2x1bW5zLCBzZXRNYXhDb2x1bW5zXSA9IHVzZVN0YXRlKDEwMCk7XG4gICAgY29uc3QgW3dpZGdldExvYWRlZCwgc2V0V2lkZ2V0TG9hZGVkXSA9IHVzZVN0YXRlKGZhbHNlKTtcbiAgICBjb25zdCBjb25maWcgPSB7XG4gICAgICAgIC8vIGF0dHJpYnV0ZXM6IHRydWUsXG4gICAgICAgIC8vIGF0dHJpYnV0ZU9sZFZhbHVlOiB0cnVlLFxuICAgICAgICBjaGlsZExpc3Q6IHRydWUsIC8vIFRoaXMgaXMgYSBtdXN0IGhhdmUgZm9yIHRoZSBvYnNlcnZlciB3aXRoIHN1YnRyZWVcbiAgICAgICAgc3VidHJlZTogdHJ1ZSAvLyBTZXQgdG8gdHJ1ZSBpZiBjaGFuZ2VzIG11c3QgYWxzbyBiZSBvYnNlcnZlZCBpbiBkZXNjZW5kYW50cy5cbiAgICB9O1xuXG4gICAgY29uc3Qgc2NyZWVuU2l6ZUNoZWNrID0gKCkgPT4ge1xuICAgICAgICBjb25zdCBicmVha3BvaW50c01hcCA9IGJyZWFrcG9pbnRzLnJlZHVjZSgobWFwLCBicmVha3BvaW50KSA9PiB7XG4gICAgICAgICAgICBtYXBbYnJlYWtwb2ludC5mb3JdID0gYnJlYWtwb2ludDtcbiAgICAgICAgICAgIHJldHVybiBtYXA7XG4gICAgICAgIH0sIHt9KTtcbiAgICAgICAgY29uc3QgeyBtb2JpbGUsIHRhYmxldCwgZGVza3RvcCB9ID0gYnJlYWtwb2ludHNNYXA7XG4gICAgICAgIGNvbnN0IHdpZHRoID0gd2luZG93LmlubmVyV2lkdGg7XG5cbiAgICAgICAgaWYgKG1vYmlsZSAhPT0gdW5kZWZpbmVkICYmIHdpZHRoIDw9IG1vYmlsZS52YWx1ZSkge1xuICAgICAgICAgICAgc2V0U2NyZWVuTW9kZShcIm1vYmlsZVwiKTtcbiAgICAgICAgICAgIHNldE1heENvbHVtbnMobW9iaWxlLmNvbHVtbnMpO1xuICAgICAgICB9IGVsc2UgaWYgKHRhYmxldCAhPT0gdW5kZWZpbmVkICYmIHdpZHRoIDw9IHRhYmxldC52YWx1ZSkge1xuICAgICAgICAgICAgc2V0U2NyZWVuTW9kZShcInRhYmxldFwiKTtcbiAgICAgICAgICAgIHNldE1heENvbHVtbnModGFibGV0LmNvbHVtbnMpO1xuICAgICAgICB9IGVsc2UgaWYgKGRlc2t0b3AgIT09IHVuZGVmaW5lZCAmJiB3aWR0aCA8PSBkZXNrdG9wLnZhbHVlKSB7XG4gICAgICAgICAgICBzZXRTY3JlZW5Nb2RlKFwiZGVza3RvcFwiKTtcbiAgICAgICAgICAgIHNldE1heENvbHVtbnMoZGVza3RvcC5jb2x1bW5zKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHNldFNjcmVlbk1vZGUoXCJsYXJnZS1kZXNrdG9wXCIpO1xuICAgICAgICAgICAgc2V0TWF4Q29sdW1ucygxMDApO1xuICAgICAgICB9XG4gICAgfVxuXG4gICAgY29uc3Qgc2V0R3JpZENvbHVtbnMgPSAoKSA9PiB7XG4gICAgICAgIGlmICghdGVtcGxhdGVDb2x1bW5zPy52YWx1ZSkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgY29sdW1uQXJyYXkgPSB0ZW1wbGF0ZUNvbHVtbnMudmFsdWUuc3BsaXQoLyAoPyFbXigpXSpcXCkpLyk7XG4gICAgICAgIGNvbnN0IG1heENvbHVtbkFycmF5ID0gY29sdW1uQXJyYXkuc2xpY2UoXG4gICAgICAgICAgICAwLFxuICAgICAgICAgICAgY29sdW1uQXJyYXkubGVuZ3RoIC0gKGNvbHVtbkFycmF5Lmxlbmd0aCAtIG1heENvbHVtbnMpICsgKGtlZXBMYXN0Qm9vbGVhbiA/IC0xIDogMClcbiAgICAgICAgKTtcblxuICAgICAgICBpZiAoa2VlcExhc3RCb29sZWFuKSB7XG4gICAgICAgICAgICBtYXhDb2x1bW5BcnJheS5wdXNoKFwiZml0LWNvbnRlbnQoMTAwJSlcIik7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoUmVuZGVyQ2hldnJvbiA9PT0gXCJyaWdodFwiKSB7XG4gICAgICAgICAgICBtYXhDb2x1bW5BcnJheS5wdXNoKFwiZml0LWNvbnRlbnQoMTAwJSlcIik7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBtYXhDb2x1bW5BcnJheS51bnNoaWZ0KFwiZml0LWNvbnRlbnQoMTAwJSlcIik7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoZm9yY2VBdXRvRmlsbCkge1xuICAgICAgICAgICAgbWF4Q29sdW1uQXJyYXkuc3BsaWNlKDIsIDEsIFwiMWZyXCIpO1xuICAgICAgICB9XG5cbiAgICAgICAgd3JpdGVHcmlkVGVtcGxhdGVDb2x1bW5zKHRhYmxlQ29udGVudCwgdGVtcGxhdGVDb2x1bW5zLnByb3BlcnR5LCBtYXhDb2x1bW5BcnJheS5qb2luKFwiIFwiKSk7XG4gICAgfVxuXG4gICAgY29uc3QgdG9nZ2xlVHJDb2xsYXBzZSA9IChldmVudCwgY2hldnJvbkJ0bikgPT4ge1xuICAgICAgICBjb25zdCBub3RDb2xsYXBzZWQgPSBbXG4gICAgICAgICAgICAuLi5kb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKFwiLnRyLXJlc3AtY29sbGFwc2libGU6bm90KC50ci1yZXNwLWNvbGxhcHNpYmxlLS1jb2xsYXBzZWQpXCIpXG4gICAgICAgIF07XG4gICAgICAgIGlmIChub3RDb2xsYXBzZWQubGVuZ3RoKSB7XG4gICAgICAgICAgICBub3RDb2xsYXBzZWQuZm9yRWFjaChjaGV2cm9uUm93ID0+IHtcbiAgICAgICAgICAgICAgICBjb25zdCByb3dCdG4gPSBjaGV2cm9uUm93LnBhcmVudEVsZW1lbnQucXVlcnlTZWxlY3RvcihcIi5idG4tdGQtcmVzcC1jb2xsYXBzZVwiKTtcbiAgICAgICAgICAgICAgICBpZiAocm93QnRuICE9PSBjaGV2cm9uQnRuKSB7XG4gICAgICAgICAgICAgICAgICAgIGNoZXZyb25Sb3cuY2xhc3NMaXN0LnRvZ2dsZShcInRyLXJlc3AtY29sbGFwc2libGUtLWNvbGxhcHNlZFwiKTtcbiAgICAgICAgICAgICAgICAgICAgY2hldnJvblJvdy5wYXJlbnRFbGVtZW50XG4gICAgICAgICAgICAgICAgICAgICAgICAucXVlcnlTZWxlY3RvcihcIi5idG4tdGQtcmVzcC1jb2xsYXBzZVwiKVxuICAgICAgICAgICAgICAgICAgICAgICAgLmNsYXNzTGlzdC50b2dnbGUoXCJidG4tdGQtcmVzcC1jb2xsYXBzZS0tYWN0aXZlXCIpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0pO1xuICAgICAgICB9XG5cbiAgICAgICAgY2hldnJvbkJ0bi5jbGFzc0xpc3QudG9nZ2xlKFwiYnRuLXRkLXJlc3AtY29sbGFwc2UtLWFjdGl2ZVwiKTtcbiAgICAgICAgZXZlbnQudGFyZ2V0XG4gICAgICAgICAgICAuY2xvc2VzdChcIi50clwiKVxuICAgICAgICAgICAgLnF1ZXJ5U2VsZWN0b3IoXCIudHItcmVzcC1jb2xsYXBzaWJsZVwiKVxuICAgICAgICAgICAgLmNsYXNzTGlzdC50b2dnbGUoXCJ0ci1yZXNwLWNvbGxhcHNpYmxlLS1jb2xsYXBzZWRcIik7XG4gICAgfVxuXG4gICAgY29uc3QgaW5zZXJ0Q2hldnJvbkNlbGwgPSAocm93LCBzZWxlY3RvciwgZXh0cmFIdG1sKSA9PiB7XG4gICAgICAgIGlmIChyb3cucXVlcnlTZWxlY3RvcihgJHtzZWxlY3Rvcn0uY2hldnJvbi10aCwgJHtzZWxlY3Rvcn0uY2hldnJvbi10ZGApKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBmaXJzdENlbGwgPSByb3cucXVlcnlTZWxlY3RvcihzZWxlY3Rvcik7XG4gICAgICAgIGlmICghZmlyc3RDZWxsKSB7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoUmVuZGVyQ2hldnJvbiA9PT0gXCJsZWZ0XCIpIHtcbiAgICAgICAgICAgIHJvdy5pbnNlcnRBZGphY2VudEhUTUwoXCJhZnRlcmJlZ2luXCIsIGV4dHJhSHRtbCk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBzZWxlY3RDZWxsID0gcm93LnF1ZXJ5U2VsZWN0b3IoYCR7c2VsZWN0b3J9Om50aC1jaGlsZCgke21heENvbHVtbnMgKyAxfSlgKTtcbiAgICAgICAgc2VsZWN0Q2VsbD8uaW5zZXJ0QWRqYWNlbnRIVE1MKFwiYmVmb3JlYmVnaW5cIiwgZXh0cmFIdG1sKTtcbiAgICB9O1xuXG4gICAgY29uc3QgcmVuZGVyQ2hldnJvbiA9IChyb3cpID0+IHtcbiAgICAgICAgY29uc3QgZXh0cmFUSCA9IGA8ZGl2IGNsYXNzPVwidGggY2hldnJvbi10aFwiIHJvbGU9XCJjb2x1bW5oZWFkZXJcIj48ZGl2IGNsYXNzPVwiY29sdW1uLWNvbnRhaW5lclwiPiZuYnNwOzwvZGl2PjwvZGl2PmA7XG4gICAgICAgIGluc2VydENoZXZyb25DZWxsKHJvdywgXCIudGhcIiwgZXh0cmFUSCk7XG5cbiAgICAgICAgY29uc3QgYm9yZGVyQ2xhc3MgPSByb3cucXVlcnlTZWxlY3RvcihcIi50ZC1ib3JkZXJzXCIpID8gXCJ0ZC1ib3JkZXJzIFwiIDogXCJcIjtcbiAgICAgICAgY29uc3QgY2xpY2thYmxlQ2xhc3MgPSByb3cucXVlcnlTZWxlY3RvcihcIi50ZC5jbGlja2FibGVcIikgPyBcImNsaWNrYWJsZVwiIDogXCJcIjtcbiAgICAgICAgY29uc3QgZXh0cmFURCA9IGA8ZGl2IGNsYXNzPVwidGQgY2hldnJvbi10ZCBidG4tdGQtcmVzcC1jb2xsYXBzZSAke2JvcmRlckNsYXNzfSR7Y2xpY2thYmxlQ2xhc3N9XCIgcm9sZT1cImdyaWRjZWxsXCI+PGRpdiBjbGFzcz1cInRkLWN1c3RvbS1jb250ZW50XCI+PHN2ZyBoZWlnaHQ9XCIxNlwiIHdpZHRoPVwiMTZcIiB2aWV3Qm94PVwiMCAwIDE2IDE2XCIgeG1sbnM9XCJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2Z1wiIGZpbGw9XCJjdXJyZW50Q29sb3JcIj48cGF0aCBkPVwiTTguMDAwMDQgMTEuMTM2OUM4LjIxMDMzIDExLjEzNjkgOC4zODc0MSAxMS4wNTM5IDguNTQ3ODkgMTAuODkzNEwxMi40OTM1IDYuODUzNjhDMTIuNjIwOCA2LjcyMDg3IDEyLjY4NzIgNi41NjU5MiAxMi42ODcyIDYuMzc3NzdDMTIuNjg3MiA1Ljk5MDQgMTIuMzgyOSA1LjY4NjA0IDEyLjAwNjYgNS42ODYwNEMxMS44MjM5IDUuNjg2MDQgMTEuNjQ2OSA1Ljc2MzUxIDExLjUwODUgNS45MDE4Nkw4LjAwNTU3IDkuNTA0MzlMNC40OTE1OCA1LjkwMTg2QzQuMzU4NzYgNS43NjkwNCA0LjE4NzIyIDUuNjg2MDQgMy45OTM1MyA1LjY4NjA0QzMuNjE3MjMgNS42ODYwNCAzLjMxMjg3IDUuOTkwNCAzLjMxMjg3IDYuMzc3NzdDMy4zMTI4NyA2LjU2MDM4IDMuMzg0ODEgNi43MjA4NyAzLjUxMjA4IDYuODUzNjhMNy40NTc3MiAxMC44OTM0QzcuNjIzNzQgMTEuMDU5NCA3Ljc5NTI5IDExLjEzNjkgOC4wMDAwNCAxMS4xMzY5WlwiLz48L3N2Zz48L2Rpdj48L2Rpdj5gO1xuICAgICAgICBpbnNlcnRDaGV2cm9uQ2VsbChyb3csIFwiLnRkXCIsIGV4dHJhVEQpO1xuICAgIH1cblxuICAgIGNvbnN0IHJlbmRlckNvbGxhcHNpYmxlRGl2ID0gKHJvdykgPT4ge1xuICAgICAgICBjb25zdCBjb2xsYXBzaWJsZURpdiA9IGA8ZGl2IGNsYXNzPVwidHItcmVzcC1jb2xsYXBzaWJsZSB0ci1yZXNwLWNvbGxhcHNpYmxlLS1jb2xsYXBzZWRcIj48L2Rpdj5gO1xuICAgICAgICBpZiAoIXJvdy5xdWVyeVNlbGVjdG9yKFwiLnRyLXJlc3AtY29sbGFwc2libGVcIikpIHtcbiAgICAgICAgICAgIHJvdy5pbnNlcnRBZGphY2VudEhUTUwoXCJiZWZvcmVlbmRcIiwgY29sbGFwc2libGVEaXYpO1xuICAgICAgICB9XG4gICAgfTtcblxuICAgIGNvbnN0IG1vdmVDb2x1bW5zSW5zaWRlQ29sbGFwc2libGVEaXYgPSAocm93KSA9PiB7XG4gICAgICAgIGNvbnN0IGVuZEluZGV4ID0ga2VlcExhc3RCb29sZWFuID8gLTEgOiAwO1xuICAgICAgICBjb25zdCBUSHMgPSBbLi4ucm93LnF1ZXJ5U2VsZWN0b3JBbGwoXCIudGhcIildO1xuXG4gICAgICAgIGlmIChUSHMubGVuZ3RoKSB7XG4gICAgICAgICAgICBjb25zdCBzdGFydEluZGV4ID0gVEhzLmxlbmd0aCAtIChUSHMubGVuZ3RoIC0gbWF4Q29sdW1ucykgKyAoa2VlcExhc3RCb29sZWFuID8gLTEgOiAwKTtcblxuICAgICAgICAgICAgaWYgKGtlZXBMYXN0Qm9vbGVhbikge1xuICAgICAgICAgICAgICAgIFRIcy5zbGljZShzdGFydEluZGV4LCBlbmRJbmRleCkuZm9yRWFjaChUSCA9PiB7XG4gICAgICAgICAgICAgICAgICAgIFRILmNsYXNzTGlzdC5hZGQoXCJoaWRkZW5cIik7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIFRIcy5zbGljZShzdGFydEluZGV4KS5mb3JFYWNoKFRIID0+IHtcbiAgICAgICAgICAgICAgICAgICAgVEguY2xhc3NMaXN0LmFkZChcImhpZGRlblwiKTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IFREcyA9IFsuLi5yb3cucXVlcnlTZWxlY3RvckFsbChcIi50ZFwiKV07XG4gICAgICAgIGlmIChURHMubGVuZ3RoKSB7XG4gICAgICAgICAgICBjb25zdCBzdGFydEluZGV4ID0gVERzLmxlbmd0aCAtIChURHMubGVuZ3RoIC0gbWF4Q29sdW1ucykgKyAoa2VlcExhc3RCb29sZWFuID8gLTEgOiAwKTtcblxuICAgICAgICAgICAgaWYgKGtlZXBMYXN0Qm9vbGVhbikge1xuICAgICAgICAgICAgICAgIFREcy5zbGljZShzdGFydEluZGV4LCBlbmRJbmRleCkuZm9yRWFjaCgoVEQsIGluZGV4KSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIFRELmNsYXNzTGlzdC5hZGQoXCJoaWRkZW5cIik7XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGhlYWRlcnMgPSBbXG4gICAgICAgICAgICAgICAgICAgICAgICAuLi5kYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LnF1ZXJ5U2VsZWN0b3JBbGwoXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgJy53aWRnZXQtZGF0YWdyaWQgLnRyW3JvbGU9XCJyb3dcIl06Zmlyc3QtY2hpbGQgLnRoLmhpZGRlbidcbiAgICAgICAgICAgICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgICAgICAgXTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgY29sbGFwc2libGUgPSByb3cucXVlcnlTZWxlY3RvcihcIi50ci1yZXNwLWNvbGxhcHNpYmxlXCIpO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBjb2xsYXBzaWJsZUNvbnRlbnQgPSBgPGRpdiBjbGFzcz1cInRyLXJlc3AtY29sbGFwc2libGVfX2l0ZW1cIj5cbiAgICAgICAgICAgICAgICAgICAgICAgIDxwIGNsYXNzPVwidGQtdGV4dCB0ZXh0LWJvbGQgbm9tYXJnaW5cIj4ke2hlYWRlcnNbaW5kZXhdPy5xdWVyeVNlbGVjdG9yKFwic3BhblwiKS5pbm5lckhUTUx9PC9wPlxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGQtdGV4dFwiPiR7VEQucXVlcnlTZWxlY3RvcihcInNwYW5cIik/LmlubmVySFRNTH08L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgICAgICA8L2Rpdj5gO1xuICAgICAgICAgICAgICAgICAgICBjb2xsYXBzaWJsZS5pbnNlcnRBZGphY2VudEhUTUwoXCJiZWZvcmVlbmRcIiwgY29sbGFwc2libGVDb250ZW50KTtcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgVERzLnNsaWNlKHN0YXJ0SW5kZXgpLmZvckVhY2goKFRELCBpbmRleCkgPT4ge1xuICAgICAgICAgICAgICAgICAgICBURC5jbGFzc0xpc3QuYWRkKFwiaGlkZGVuXCIpO1xuICAgICAgICAgICAgICAgICAgICBjb25zdCBoZWFkZXJzID0gW1xuICAgICAgICAgICAgICAgICAgICAgICAgLi4uZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudC5xdWVyeVNlbGVjdG9yQWxsKFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICcud2lkZ2V0LWRhdGFncmlkIC50cltyb2xlPVwicm93XCJdOmZpcnN0LWNoaWxkIC50aC5oaWRkZW4nXG4gICAgICAgICAgICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgICAgICAgIF07XG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGNvbGxhcHNpYmxlID0gcm93LnF1ZXJ5U2VsZWN0b3IoXCIudHItcmVzcC1jb2xsYXBzaWJsZVwiKTtcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgY29sbGFwc2libGVDb250ZW50ID0gYDxkaXYgY2xhc3M9XCJ0ci1yZXNwLWNvbGxhcHNpYmxlX19pdGVtXCI+XG4gICAgICAgICAgICAgICAgICAgIDxwIGNsYXNzPVwidGQtdGV4dCB0ZXh0LWJvbGQgbm9tYXJnaW5cIj4ke2hlYWRlcnNbaW5kZXhdPy5xdWVyeVNlbGVjdG9yKFwic3BhblwiKS5pbm5lckhUTUx9PC9wPlxuICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0ZC10ZXh0XCI+JHtURC5xdWVyeVNlbGVjdG9yKFwic3BhblwiKT8uaW5uZXJIVE1MfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgPC9kaXY+YDtcbiAgICAgICAgICAgICAgICAgICAgY29sbGFwc2libGUuaW5zZXJ0QWRqYWNlbnRIVE1MKFwiYmVmb3JlZW5kXCIsIGNvbGxhcHNpYmxlQ29udGVudCk7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCByZW5kZXJFbGVtZW50cyA9ICgpID0+IHtcbiAgICAgICAgLy8gUHJvY2VzcyBlYWNoIHJvd1xuICAgICAgICBkYXRhZ3JpZFJvd3NSZWYuY3VycmVudC5mb3JFYWNoKHJvdyA9PiB7XG4gICAgICAgICAgICByZW5kZXJDb2xsYXBzaWJsZURpdihyb3cpO1xuICAgICAgICAgICAgbW92ZUNvbHVtbnNJbnNpZGVDb2xsYXBzaWJsZURpdihyb3cpO1xuICAgICAgICAgICAgcmVuZGVyQ2hldnJvbihyb3cpO1xuICAgICAgICB9KTtcblxuICAgICAgICBjb25zdCBjaGV2cm9uQnRucyA9IFsuLi5kYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LnF1ZXJ5U2VsZWN0b3JBbGwoXCIuYnRuLXRkLXJlc3AtY29sbGFwc2VcIildO1xuICAgICAgICBjaGV2cm9uQnRucy5mb3JFYWNoKGNoZXZyb25CdG4gPT5cbiAgICAgICAgICAgIGNoZXZyb25CdG4uYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsIGV2ZW50ID0+IHRvZ2dsZVRyQ29sbGFwc2UoZXZlbnQsIGNoZXZyb25CdG4pKVxuICAgICAgICApO1xuICAgIH1cblxuICAgIGNvbnN0IHJlc2V0Q29sbGFwc2libGVzID0gKCkgPT4ge1xuICAgICAgICBjb25zdCBhbGxDb2xsYXBzaWJsZXMgPSBbLi4uKGRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQ/LnF1ZXJ5U2VsZWN0b3JBbGwoXCIudHItcmVzcC1jb2xsYXBzaWJsZVwiKSB8fCBbXSldO1xuICAgICAgICBhbGxDb2xsYXBzaWJsZXMuZm9yRWFjaChjb2xsYXBzaWJsZSA9PiBjb2xsYXBzaWJsZS5yZW1vdmUoKSk7XG4gICAgfVxuXG4gICAgY29uc3QgcmVzZXRIaWRkZW5Db2x1bW5zID0gKCkgPT4ge1xuICAgICAgICBjb25zdCBoaWRkZW5Db2x1bW5zID0gWy4uLmRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQ/LnF1ZXJ5U2VsZWN0b3JBbGwoXCIudGguaGlkZGVuLCAudGQuaGlkZGVuXCIpXTtcbiAgICAgICAgaGlkZGVuQ29sdW1ucy5mb3JFYWNoKGhpZGRlbkNvbHVtbiA9PiBoaWRkZW5Db2x1bW4uY2xhc3NMaXN0LnJlbW92ZShcImhpZGRlblwiKSk7XG4gICAgfVxuXG4gICAgY29uc3QgcmVzZXRDaGV2cm9ucyA9ICgpID0+IHtcbiAgICAgICAgY29uc3Qgcm93cyA9IFsuLi5kYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJy50cltyb2xlPVwicm93XCJdJyldO1xuICAgICAgICByb3dzLmZvckVhY2gocm93ID0+IHtcbiAgICAgICAgICAgIHJvdy5xdWVyeVNlbGVjdG9yKFwiLnRoLmNoZXZyb24tdGhcIik/LnJlbW92ZSgpO1xuICAgICAgICAgICAgcm93LnF1ZXJ5U2VsZWN0b3IoXCIudGQuY2hldnJvbi10ZFwiKT8ucmVtb3ZlKCk7XG4gICAgICAgIH0pO1xuICAgIH1cblxuICAgIGNvbnN0IG9uU29ydCA9ICgpID0+IHtcbiAgICAgICAgc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgICAgICByZXNldENvbGxhcHNpYmxlcygpO1xuICAgICAgICAgICAgcmVzZXRIaWRkZW5Db2x1bW5zKCk7XG4gICAgICAgICAgICByZXNldENoZXZyb25zKCk7XG4gICAgICAgICAgICByZW5kZXJFbGVtZW50cygpO1xuICAgICAgICB9LCAxMDApO1xuICAgIH1cblxuICAgIHVzZUVmZmVjdCgoKSA9PiB7XG4gICAgICAgIGlmIChjYW5SZW5kZXIgJiYgc2NyZWVuTW9kZSAmJiBkYXRhZ3JpZFJvd3NSZWYuY3VycmVudC5sZW5ndGgpIHtcbiAgICAgICAgICAgIGNvbnN0IGhlYWRlcnMgPSBbLi4uZGF0YWdyaWRSb3dzUmVmLmN1cnJlbnRbMF0ucXVlcnlTZWxlY3RvckFsbChcIi50aFwiKV07XG5cbiAgICAgICAgICAgIC8vIEZvciBkZXNrdG9wIGxlYXZlIC8gcmVzdG9yZSBkZWZhdWx0LiBGb3Igb3RoZXIgc2l0dWF0aW9ucyB1cGRhdGUgdG8gbW9iaWxlIC8gdGFibGV0IGNvbHVtbnNcbiAgICAgICAgICAgIGlmIChzY3JlZW5Nb2RlID09PSBcImxhcmdlLWRlc2t0b3BcIikge1xuICAgICAgICAgICAgICAgIGlmICh0YWJsZUNvbnRlbnQgJiYgdGVtcGxhdGVDb2x1bW5zKSB7XG4gICAgICAgICAgICAgICAgICAgIHdyaXRlR3JpZFRlbXBsYXRlQ29sdW1ucyh0YWJsZUNvbnRlbnQsIHRlbXBsYXRlQ29sdW1ucy5wcm9wZXJ0eSwgdGVtcGxhdGVDb2x1bW5zLnZhbHVlKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRDb2xsYXBzaWJsZXMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRIaWRkZW5Db2x1bW5zKCk7XG4gICAgICAgICAgICAgICAgICAgIHJlc2V0Q2hldnJvbnMoKTtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIGlmICh0YWJsZUNvbnRlbnQpIHtcbiAgICAgICAgICAgICAgICAgICAgc2V0R3JpZENvbHVtbnMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRDb2xsYXBzaWJsZXMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRIaWRkZW5Db2x1bW5zKCk7XG4gICAgICAgICAgICAgICAgICAgIHJlc2V0Q2hldnJvbnMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVuZGVyRWxlbWVudHMoKTtcbiAgICAgICAgICAgICAgICAgICAgaGVhZGVycy5mb3JFYWNoKGhlYWRlciA9PiBoZWFkZXIuYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsIG9uU29ydCkpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIERldGVjdCBhIGNoYW5nZSBpbiBEYXRhIGdyaWQgMiBhZnRlciB0aGUgaW5pdGlhbCByZW5kZXJpbmcgb2YgZXZlcnl0aGluZ1xuICAgICAgICBjb25zdCBvYnNlcnZlciA9IG5ldyBNdXRhdGlvbk9ic2VydmVyKCgpID0+IHtcbiAgICAgICAgICAgIG9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICAgICAgICAgIGlmIChkYXRhZ3JpZFJvd3NSZWYuY3VycmVudCAhPT0gZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudC5xdWVyeVNlbGVjdG9yQWxsKFwiLnRyW3JvbGU9cm93XVwiKSkge1xuICAgICAgICAgICAgICAgIGRhdGFncmlkUm93c1JlZi5jdXJyZW50ID0gWy4uLmRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQucXVlcnlTZWxlY3RvckFsbChcIi50cltyb2xlPXJvd11cIildO1xuICAgICAgICAgICAgICAgIGlmIChzY3JlZW5Nb2RlICE9PSBcImxhcmdlLWRlc2t0b3BcIikge1xuICAgICAgICAgICAgICAgICAgICByZXNldENvbGxhcHNpYmxlcygpO1xuICAgICAgICAgICAgICAgICAgICByZXNldEhpZGRlbkNvbHVtbnMoKTtcbiAgICAgICAgICAgICAgICAgICAgcmVzZXRDaGV2cm9ucygpO1xuICAgICAgICAgICAgICAgICAgICByZW5kZXJFbGVtZW50cygpO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgb2JzZXJ2ZXIub2JzZXJ2ZShkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LCBjb25maWcpO1xuICAgICAgICB9KTtcblxuICAgICAgICBpZiAoZGF0YWdyaWRXaWRnZXRSZWYgJiYgZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudCkge1xuICAgICAgICAgICAgb2JzZXJ2ZXIub2JzZXJ2ZShkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LCBjb25maWcpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuICgpID0+IG9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICB9KTtcblxuICAgIHVzZUVmZmVjdCgoKSA9PiB7XG4gICAgICAgIGlmIChEUyAmJiBEUy5zdGF0dXMgPT09IFwiYXZhaWxhYmxlXCIgJiYgd2lkZ2V0TG9hZGVkID09PSB0cnVlKSB7XG4gICAgICAgICAgICBpZiAoZGF0YWdyaWRSb3dzUmVmLmN1cnJlbnQgIT09IGRhdGFncmlkV2lkZ2V0UmVmLmN1cnJlbnQucXVlcnlTZWxlY3RvckFsbChcIi50cltyb2xlPXJvd11cIikpIHtcbiAgICAgICAgICAgICAgICBkYXRhZ3JpZFJvd3NSZWYuY3VycmVudCA9IFsuLi5kYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LnF1ZXJ5U2VsZWN0b3JBbGwoXCIudHJbcm9sZT1yb3ddXCIpXTtcbiAgICAgICAgICAgICAgICBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICAgICAgICAgICAgaWYgKHNjcmVlbk1vZGUgIT09IFwibGFyZ2UtZGVza3RvcFwiKSB7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXNldENvbGxhcHNpYmxlcygpO1xuICAgICAgICAgICAgICAgICAgICAgICAgcmVzZXRIaWRkZW5Db2x1bW5zKCk7XG4gICAgICAgICAgICAgICAgICAgICAgICByZXNldENoZXZyb25zKCk7XG4gICAgICAgICAgICAgICAgICAgICAgICByZW5kZXJFbGVtZW50cygpO1xuICAgICAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgfSwgMjAwKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgIH0pO1xuXG4gICAgdXNlRWZmZWN0KCgpID0+IHtcbiAgICAgICAgY29uc3Qgb2JzZXJ2ZXIgPSBuZXcgTXV0YXRpb25PYnNlcnZlcigoKSA9PiB7XG4gICAgICAgICAgICBvYnNlcnZlci5kaXNjb25uZWN0KCk7XG4gICAgICAgICAgICBpZiAoZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudCkge1xuICAgICAgICAgICAgICAgIHNldFRhYmxlQ29udGVudChcbiAgICAgICAgICAgICAgICAgICAgZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudC5xdWVyeVNlbGVjdG9yKFwiLndpZGdldC1kYXRhZ3JpZCAud2lkZ2V0LWRhdGFncmlkLWdyaWQudGFibGVcIilcbiAgICAgICAgICAgICAgICApO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgb2JzZXJ2ZXIub2JzZXJ2ZShkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LCBjb25maWcpO1xuICAgICAgICB9KTtcblxuICAgICAgICBpZiAoZGF0YWdyaWRXaWRnZXRSZWYgJiYgZGF0YWdyaWRXaWRnZXRSZWYuY3VycmVudCkge1xuICAgICAgICAgICAgb2JzZXJ2ZXIub2JzZXJ2ZShkYXRhZ3JpZFdpZGdldFJlZi5jdXJyZW50LCBjb25maWcpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuICgpID0+IG9ic2VydmVyLmRpc2Nvbm5lY3QoKTtcbiAgICB9LCBbXSk7XG5cbiAgICB1c2VFZmZlY3QoKCkgPT4ge1xuICAgICAgICBpZiAodGFibGVDb250ZW50KSB7XG4gICAgICAgICAgICBzZXRUZW1wbGF0ZUNvbHVtbnMocmVhZEdyaWRUZW1wbGF0ZUNvbHVtbnModGFibGVDb250ZW50KSk7XG4gICAgICAgICAgICBzY3JlZW5TaXplQ2hlY2soKTtcbiAgICAgICAgICAgIHNldENhblJlbmRlcih0cnVlKTtcbiAgICAgICAgfVxuICAgIH0sIFt0YWJsZUNvbnRlbnRdKTtcblxuICAgIHVzZUVmZmVjdCgoKSA9PiB7XG4gICAgICAgIGlmIChjYW5SZW5kZXIpIHtcbiAgICAgICAgICAgIHNjcmVlblNpemVDaGVjaygpO1xuICAgICAgICAgICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoXCJyZXNpemVcIiwgc2NyZWVuU2l6ZUNoZWNrKTtcbiAgICAgICAgICAgIHNldFdpZGdldExvYWRlZCh0cnVlKTtcbiAgICAgICAgICAgIHJldHVybiAoKSA9PiB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcihcInJlc2l6ZVwiLCBzY3JlZW5TaXplQ2hlY2spO1xuICAgICAgICB9XG4gICAgfSwgW2NhblJlbmRlcl0pO1xuXG4gICAgcmV0dXJuIChcbiAgICAgICAgPGRpdiBjbGFzc05hbWU9e2ByZXNwb25zaXZlLWRhdGFncmlkICR7c3R5bGV9YH0gcmVmPXtkYXRhZ3JpZFdpZGdldFJlZn0+XG4gICAgICAgICAgICB7ZGF0YUdyaWRXaWRnZXR9XG4gICAgICAgIDwvZGl2PlxuICAgICk7XG59XG4iXSwibmFtZXMiOlsiR1JJRF9URU1QTEFURV9WQVIiLCJHUklEX1RFTVBMQVRFX0xFR0FDWSIsInJlYWRHcmlkVGVtcGxhdGVDb2x1bW5zIiwiZWxlbWVudCIsImNzc1ZhciIsInN0eWxlIiwiZ2V0UHJvcGVydHlWYWx1ZSIsInRyaW0iLCJwcm9wZXJ0eSIsInZhbHVlIiwibGVnYWN5IiwiZ3JpZFRlbXBsYXRlQ29sdW1ucyIsInN0eWxlQXR0ciIsImdldEF0dHJpYnV0ZSIsImNzc1Zhck1hdGNoIiwibWF0Y2giLCJsZWdhY3lNYXRjaCIsIndyaXRlR3JpZFRlbXBsYXRlQ29sdW1ucyIsIm5vcm1hbGl6ZWQiLCJyZXBsYWNlIiwic2V0UHJvcGVydHkiLCJyZW1vdmVQcm9wZXJ0eSIsIlJlc3BvbnNpdmVEYXRhZ3JpZFR3byIsImJyZWFrcG9pbnRzIiwiZGF0YUdyaWRXaWRnZXQiLCJEUyIsImZvcmNlQXV0b0ZpbGwiLCJrZWVwTGFzdEJvb2xlYW4iLCJSZW5kZXJDaGV2cm9uIiwicmVzdCIsImNsYXNzIiwiZGF0YWdyaWRXaWRnZXRSZWYiLCJ1c2VSZWYiLCJkYXRhZ3JpZFJvd3NSZWYiLCJ0YWJsZUNvbnRlbnQiLCJzZXRUYWJsZUNvbnRlbnQiLCJ1c2VTdGF0ZSIsImNhblJlbmRlciIsInNldENhblJlbmRlciIsInRlbXBsYXRlQ29sdW1ucyIsInNldFRlbXBsYXRlQ29sdW1ucyIsInNjcmVlbk1vZGUiLCJzZXRTY3JlZW5Nb2RlIiwibWF4Q29sdW1ucyIsInNldE1heENvbHVtbnMiLCJ3aWRnZXRMb2FkZWQiLCJzZXRXaWRnZXRMb2FkZWQiLCJjb25maWciLCJjaGlsZExpc3QiLCJzdWJ0cmVlIiwic2NyZWVuU2l6ZUNoZWNrIiwiYnJlYWtwb2ludHNNYXAiLCJyZWR1Y2UiLCJtYXAiLCJicmVha3BvaW50IiwiZm9yIiwibW9iaWxlIiwidGFibGV0IiwiZGVza3RvcCIsIndpZHRoIiwid2luZG93IiwiaW5uZXJXaWR0aCIsInVuZGVmaW5lZCIsImNvbHVtbnMiLCJzZXRHcmlkQ29sdW1ucyIsImNvbHVtbkFycmF5Iiwic3BsaXQiLCJtYXhDb2x1bW5BcnJheSIsInNsaWNlIiwibGVuZ3RoIiwicHVzaCIsInVuc2hpZnQiLCJzcGxpY2UiLCJqb2luIiwidG9nZ2xlVHJDb2xsYXBzZSIsImV2ZW50IiwiY2hldnJvbkJ0biIsIm5vdENvbGxhcHNlZCIsImRvY3VtZW50IiwicXVlcnlTZWxlY3RvckFsbCIsImZvckVhY2giLCJjaGV2cm9uUm93Iiwicm93QnRuIiwicGFyZW50RWxlbWVudCIsInF1ZXJ5U2VsZWN0b3IiLCJjbGFzc0xpc3QiLCJ0b2dnbGUiLCJ0YXJnZXQiLCJjbG9zZXN0IiwiaW5zZXJ0Q2hldnJvbkNlbGwiLCJyb3ciLCJzZWxlY3RvciIsImV4dHJhSHRtbCIsImZpcnN0Q2VsbCIsImluc2VydEFkamFjZW50SFRNTCIsInNlbGVjdENlbGwiLCJyZW5kZXJDaGV2cm9uIiwiZXh0cmFUSCIsImJvcmRlckNsYXNzIiwiY2xpY2thYmxlQ2xhc3MiLCJleHRyYVREIiwicmVuZGVyQ29sbGFwc2libGVEaXYiLCJjb2xsYXBzaWJsZURpdiIsIm1vdmVDb2x1bW5zSW5zaWRlQ29sbGFwc2libGVEaXYiLCJlbmRJbmRleCIsIlRIcyIsInN0YXJ0SW5kZXgiLCJUSCIsImFkZCIsIlREcyIsIlREIiwiaW5kZXgiLCJoZWFkZXJzIiwiY3VycmVudCIsImNvbGxhcHNpYmxlIiwiY29sbGFwc2libGVDb250ZW50IiwiaW5uZXJIVE1MIiwicmVuZGVyRWxlbWVudHMiLCJjaGV2cm9uQnRucyIsImFkZEV2ZW50TGlzdGVuZXIiLCJyZXNldENvbGxhcHNpYmxlcyIsImFsbENvbGxhcHNpYmxlcyIsInJlbW92ZSIsInJlc2V0SGlkZGVuQ29sdW1ucyIsImhpZGRlbkNvbHVtbnMiLCJoaWRkZW5Db2x1bW4iLCJyZXNldENoZXZyb25zIiwicm93cyIsIm9uU29ydCIsInNldFRpbWVvdXQiLCJ1c2VFZmZlY3QiLCJoZWFkZXIiLCJvYnNlcnZlciIsIk11dGF0aW9uT2JzZXJ2ZXIiLCJkaXNjb25uZWN0Iiwib2JzZXJ2ZSIsInN0YXR1cyIsInJlbW92ZUV2ZW50TGlzdGVuZXIiLCJfanN4IiwiY2xhc3NOYW1lIiwicmVmIiwiY2hpbGRyZW4iXSwibWFwcGluZ3MiOiI7OztBQUdBLE1BQU1BLGlCQUFpQixHQUFHLGlDQUFpQztBQUMzRCxNQUFNQyxvQkFBb0IsR0FBRyx1QkFBdUI7QUFFcEQsTUFBTUMsdUJBQXVCLEdBQUdDLE9BQU8sSUFBSTtFQUN2QyxJQUFJLENBQUNBLE9BQU8sRUFBRTtBQUNWLElBQUEsT0FBTyxJQUFJO0FBQ2YsRUFBQTtBQUVBLEVBQUEsTUFBTUMsTUFBTSxHQUFHRCxPQUFPLENBQUNFLEtBQUssQ0FBQ0MsZ0JBQWdCLENBQUNOLGlCQUFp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
