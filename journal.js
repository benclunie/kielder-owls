(() => {
  "use strict";

  const svgNamespace = "http://www.w3.org/2000/svg";
  const charts = new WeakMap();
  const managed = "#215c46";
  const unmanaged = "#61747c";
  const definitions = {
    territories: {
      title: "Occupied owl territories", unit: "Expected territorial pairs per 100 km²",
      steps: 7, ticks: [20, 25, 30, 35], period: "Spring census"
    },
    breeding: {
      title: "Breeding owl pairs", unit: "Expected breeding pairs per 100 km²",
      steps: 6, ticks: [0, 10, 20, 30, 40], period: "Spring census",
      empty: "Play the first spring to record how many pairs attempt to breed."
    },
    voles: {
      title: "Prey available to owls", unit: "Equivalent voles per hectare of grassy habitat",
      steps: 12, ticks: [0, 50, 100, 150, 200], period: "Season",
      empty: "Play a season to record the prey available to the owls."
    }
  };
  let chartId = 0;

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function svgPart(tag, attributes = {}, text) {
    const element = document.createElementNS(svgNamespace, tag);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function addStyle() {
    if (document.getElementById("kielder-journal-style")) return;
    const style = make("style");
    style.id = "kielder-journal-style";
    style.textContent = `
      .field-chart {margin:0;min-width:0;color:#193a30;font-family:system-ui,sans-serif}
      .field-chart .journal-head {display:flex;flex-wrap:wrap;align-items:baseline;gap:.3rem 1rem;margin-bottom:.25rem}
      .field-chart .journal-title {margin:0;color:#173f33;font-size:1.05rem;line-height:1.35;font-weight:750}
      .field-chart .journal-unit {font-size:.86rem;line-height:1.4;color:#425c51}
      .field-chart .journal-svg {display:block;width:100%;height:195px;overflow:visible;font-family:system-ui,sans-serif}
      .field-chart .journal-legend {display:flex;flex-wrap:wrap;align-items:center;gap:.35rem 1.1rem;margin:.35rem 0 .35rem;padding:0;list-style:none}
      .field-chart .journal-legend li {display:flex;align-items:center;gap:.4rem;color:#324e42;font-size:.88rem}
      .field-chart .journal-line {display:inline-block;box-sizing:content-box;width:24px;height:0;border-top:3px solid ${managed}}
      .field-chart .journal-line-unmanaged {border-top:2px dashed ${unmanaged}}
      .field-chart .journal-note {margin:.15rem 0 .6rem;color:#425c51;line-height:1.4;font-size:.87rem}
      .field-chart .journal-empty {margin:.65rem 0;color:#425c51;font-size:.95rem}
      .field-chart .journal-detail {margin:.65rem 0 0;border-top:1px solid #c8d2c3}
      .field-chart .journal-detail summary {width:fit-content;padding:.65rem .25rem .65rem 0;color:#24533e;font-size:.92rem;font-weight:650;cursor:pointer}
      .field-chart .journal-detail summary:focus-visible {outline:2px solid #426849;outline-offset:3px}
      .field-chart .journal-tablebox {overflow-x:auto;max-width:100%}
      .field-chart .journal-table {width:100%;border-collapse:collapse;font-size:.9rem;font-variant-numeric:tabular-nums}
      .field-chart .journal-table th,.field-chart .journal-table td {padding:.4rem .45rem;text-align:right;border-bottom:1px solid #d3dccf;color:#254437;line-height:1.3}
      .field-chart .journal-table th:first-child {text-align:left}
      .field-chart .journal-table tbody th {font-weight:550}
      .field-chart .journal-hidden {position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
    `;
    document.head.append(style);
  }

  function valuesFor(run, metric) {
    if (metric === "territories") {
      const springs = [{ label: "Year 1", value: run.initial.territories }];
      for (const e of run.events) {
        if (e.season === "autumn") springs.push({ label: `Year ${e.year + 1}`, value: e.nextTerritories });
      }
      return springs;
    }
    if (metric === "breeding") {
      return run.events.filter(e => e.season === "spring")
        .map(e => ({ label: `Year ${e.year}`, value: e.breedingPairs }));
    }
    return run.events.map(e => ({
      label: `${e.season === "spring" ? "Spring" : "Autumn"} ${e.year}`, value: e.voleDensity
    }));
  }

  function dataTable(config, data) {
    const details = make("details", "journal-detail");
    details.append(make("summary", "", "View recorded values"));
    const box = make("div", "journal-tablebox");
    const table = make("table", "journal-table");
    table.append(make("caption", "journal-hidden", `${config.title}. ${config.unit}.`));
    const header = table.createTHead().insertRow();
    for (const name of [config.period, "Your woodland", "Unmanaged"]) {
      const cell = make("th", "", name);
      cell.scope = "col";
      header.append(cell);
    }
    const body = table.createTBody();
    for (const d of data) {
      const row = body.insertRow();
      const label = make("th", "", d.label);
      label.scope = "row";
      row.append(label);
      row.insertCell().textContent = d.ours.toFixed(1);
      row.insertCell().textContent = d.base.toFixed(1);
    }
    box.append(table);
    details.append(box);
    return details;
  }

  function legend() {
    const list = make("ul", "journal-legend");
    for (const [name, className] of [["Your woodland", "journal-line"], ["Unmanaged", "journal-line journal-line-unmanaged"]]) {
      const item = make("li");
      item.append(make("span", className), document.createTextNode(name));
      list.append(item);
    }
    return list;
  }

  function draw(svg, config, data, metric, width) {
    const height = 195;
    const left = 35;
    const right = width - 15;
    const top = 12;
    const bottom = metric === "voles" ? 146 : 157;
    const minY = config.ticks[0];
    const maxY = config.ticks.at(-1);
    const x = i => left + i * (right - left) / (config.steps - 1);
    const y = v => bottom - (v - minY) / (maxY - minY) * (bottom - top);
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    // Only the plot group is redrawn on resize, preserving its accessible name.
    const plot = svg.lastElementChild;
    plot.replaceChildren();
    function textLabel(horizontal, vertical, text, anchor = "middle") {
      plot.append(svgPart("text", {
        x: horizontal, y: vertical, fill: "#455d51", "font-size": 12, "text-anchor": anchor
      }, text));
    }
    for (const value of config.ticks) {
      const at = y(value);
      plot.append(svgPart("line", { x1: left, x2: right, y1: at, y2: at, stroke: "#d4dbce", "stroke-width": 1 }));
      textLabel(left - 7, at + 4, value, "end");
    }
    if (metric === "voles") {
      for (let index = 0; index < config.steps; index += 2) {
        textLabel(x(index), bottom + 17, "S");
        textLabel(x(index + 1), bottom + 17, "A");
        textLabel((x(index) + x(index + 1)) / 2, bottom + 34, `Y${index / 2 + 1}`);
      }
    } else {
      for (let index = 0; index < config.steps; index++) textLabel(x(index), bottom + 18, index + 1);
      textLabel((left + right) / 2, bottom + 35, "Spring census year");
    }
    // A wide solid line and thin dashed overlay remain distinguishable when equal.
    for (const [key, colour, weight] of [["ours", managed, 3.4], ["base", unmanaged, 1.8]]) {
      const points = data.map((d, i) => `${x(i)},${y(d[key])}`).join(" ");
      if (data.length > 1) plot.append(svgPart("polyline", {
        points, fill: "none", stroke: colour, "stroke-width": weight,
        "stroke-dasharray": key === "base" ? "5 5" : "none", "stroke-linejoin": "round"
      }));
      for (const [index, d] of data.entries()) {
        plot.append(svgPart("circle", {
          cx: x(index), cy: y(d[key]), r: key === "ours" ? 4 : 2,
          fill: key === "ours" ? colour : "#fbfbf2", stroke: colour, "stroke-width": 1
        }));
      }
    }
  }

  /** Render only recorded observations, against the same elapsed unmanaged run. */
  function render(element, simulation, metric = "territories") {
    addStyle();
    charts.get(element)?.disconnect();
    charts.delete(element);
    element.replaceChildren();
    if (!Object.hasOwn(definitions, metric)) metric = "territories";
    const config = definitions[metric];
    const unmanagedRun = globalThis.OwlModel.baseline(simulation.events.length);
    const ours = valuesFor(simulation, metric);
    const reference = valuesFor(unmanagedRun, metric);
    const data = ours.map((d, i) => ({ label: d.label, ours: d.value, base: reference[i].value }));
    const figure = make("figure", "field-chart");
    const caption = make("figcaption", "journal-head");
    caption.append(make("strong", "journal-title", config.title), make("span", "journal-unit", config.unit));
    figure.append(caption);
    element.append(figure);
    if (!data.length) {
      figure.append(make("p", "journal-empty", config.empty));
      return;
    }
    const id = `woodland-journal-${++chartId}`;
    const svg = svgPart("svg", { class: "journal-svg", role: "img", "aria-labelledby": id, "aria-describedby": `${id}-description` });
    svg.append(svgPart("title", {id}, config.title));
    const latest = data.at(-1);
    svg.append(svgPart("desc", {id: `${id}-description`}, `${config.unit}. Latest observation, ${latest.label}. Your woodland: ${latest.ours.toFixed(1)}. Unmanaged: ${latest.base.toFixed(1)}. Recorded values follow the chart.`));
    svg.append(svgPart("g", { "aria-hidden": "true" }));
    figure.append(legend(), svg);
    if (metric === "voles") figure.append(make("p", "journal-note", "Each year has a spring (S) and autumn (A) observation."));
    figure.append(dataTable(config, data));
    let lastWidth;
    function fit() {
      const width = Math.max(216, Math.round(figure.getBoundingClientRect().width) || 560);
      if (width === lastWidth) return;
      draw(svg, config, data, metric, width);
      lastWidth = width;
    }
    fit();
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(fit);
      observer.observe(figure);
      charts.set(element, observer);
    }
  }

  globalThis.OwlJournal = Object.freeze({ render });
})();
