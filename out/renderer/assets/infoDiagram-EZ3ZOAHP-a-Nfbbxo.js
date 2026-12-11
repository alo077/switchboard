import { _ as __name, l as log, S as selectSvgElement, d as configureSvgSize } from "./mermaid.core--V0OdSOe.js";
import { p as parse } from "./cynefin-EF2NZ3EQ-CVO3j2VX.js";
import "./index-CUS1FksG.js";
import "./vendor-react-CCbeDaYX.js";
import "./vendor-icons-CZe2WLBe.js";
import "./vendor-katex-Dl3DGkI_.js";
import "./vendor-markdown-DPwJG1hc.js";
var parser = {
  parse: /* @__PURE__ */ __name(async (input) => {
    const ast = await parse("info", input);
    log.debug(ast);
  }, "parse")
};
var DEFAULT_INFO_DB = {
  version: "12.4.0"
};
var getVersion = /* @__PURE__ */ __name(() => DEFAULT_INFO_DB.version, "getVersion");
var db = {
  getVersion
};
var draw = /* @__PURE__ */ __name((text, id, version) => {
  log.debug("rendering info diagram\n" + text);
  const svg = selectSvgElement(id);
  configureSvgSize(svg, 100, 400, true);
  const group = svg.append("g");
  group.append("text").attr("x", 100).attr("y", 40).attr("class", "version").attr("font-size", 32).style("text-anchor", "middle").text(`v${version}`);
}, "draw");
var renderer = { draw };
var diagram = {
  parser,
  db,
  renderer
};
export {
  diagram
};
