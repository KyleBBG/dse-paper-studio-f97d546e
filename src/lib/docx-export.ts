function sideMarginNoteFrame(warningText: string, side: "left" | "right"): Paragraph {
  const direction =
    side === "left"
      ? TextDirection.BOTTOM_TO_TOP_LEFT_TO_RIGHT
      : TextDirection.TOP_TO_BOTTOM_RIGHT_TO_LEFT;
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 0, line: 240, lineRule: "auto" },
    frame: {
      position: {
        x: side === "left" ? 420 : PAGE_WIDTH - 860,
        y: Math.floor(PAGE_HEIGHT / 2) - 2400,
      },
      width: 440,
      height: 4800,
      anchor: {
        horizontal: FrameAnchorType.PAGE,
        vertical: FrameAnchorType.PAGE,
      },
      alignment: {
        x: side === "left" ? HorizontalPositionAlign.LEFT : HorizontalPositionAlign.RIGHT,
        y: VerticalPositionAlign.CENTER,
      },
    },
    children: [
      new TextRun({
        text: warningText,
        font: FONT,
        size: MARGIN_NOTE_SIZE,
        color: INK,
      }),
    ],
  });
}
