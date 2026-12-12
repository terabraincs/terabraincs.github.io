// STV-MAP-092: original NKCUIEpisodeViewerCC.CalculateContentRectSize.
import { getStoryFrontCanvasScale } from "./storyFrontCanvasScale.ts";
const f = Math.fround;
export const counterCaseActGridSource = {
  minimumColumns: 5, cellWidth: 350, cellHeight: 500,
  spacingX: f(-2.62), spacingY: f(10.3), horizontalInsets: 136,
};

export function layoutCounterCaseActGrid(viewWidth: number, loopWidth = viewWidth) {
  const source = counterCaseActGridSource;
  viewWidth = f(viewWidth); loopWidth = f(loopWidth);
  const minimumWidth = f(source.cellWidth * source.minimumColumns + source.spacingX * (source.minimumColumns - 1));
  const fallback = viewWidth < minimumWidth;
  const cellWidth = fallback ? f((viewWidth - source.spacingX * (source.minimumColumns - 1)) / source.minimumColumns) : source.cellWidth;
  const ratio = f(cellWidth / source.cellWidth);
  const cellHeight = fallback ? f(source.cellHeight * ratio) : source.cellHeight;
  // Source conv.i4 is applied to the evaluation stack, before a float local.
  const columns = Math.trunc((viewWidth + source.spacingX) / (source.cellWidth + source.spacingX));
  if (columns < 1) throw new RangeError("Counter Case Grid width is outside the original front Canvas range");
  const packedReferenceWidth = f(source.cellWidth * columns + source.spacingX * (columns - 1));
  const padding = Math.trunc(f((loopWidth - packedReferenceWidth) / 2));
  return { viewWidth, loopWidth, columns, cellWidth, cellHeight,
    spacingX: source.spacingX, spacingY: source.spacingY, paddingLeft: padding, paddingRight: padding };
}

export function getCounterCaseActGrid(width: number, height: number, count: number) {
  const scale = getStoryFrontCanvasScale(width, height);
  const logicalWidth = f(width / scale), logicalHeight = f(height / scale);
  const grid = layoutCounterCaseActGrid(f(logicalWidth - counterCaseActGridSource.horizontalInsets));
  const rows = Math.ceil(count / grid.columns);
  // This is the complete data-set extent. The generated-cell physical bounds
  // used by LoopScrollRect's wheel/drag are a separate STV-MAP-091 owner.
  const contentHeight = rows ? f(grid.cellHeight * rows + grid.spacingY * (rows - 1)) : 0;
  return { ...grid, scale, logicalWidth, logicalHeight, rows, count, contentHeight };
}

export function getCounterCaseActCell(grid: ReturnType<typeof layoutCounterCaseActGrid>, index: number) {
  const column = index % grid.columns, row = Math.floor(index / grid.columns);
  return { index, row, column, left: f(grid.paddingLeft + f(grid.cellWidth + grid.spacingX) * column),
    top: f(f(grid.cellHeight + grid.spacingY) * row), width: grid.cellWidth, height: grid.cellHeight };
}
