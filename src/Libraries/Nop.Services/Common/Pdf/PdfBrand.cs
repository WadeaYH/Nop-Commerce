using iTextSharp.text;
using iTextSharp.text.pdf;

namespace Nop.Services.Common.Pdf;

/// <summary>
/// Store colours and helpers for the branded PDF invoice
/// </summary>
public static partial class PdfBrand
{
    public static readonly BaseColor Ink = new(12, 14, 19);
    public static readonly BaseColor InkSoft = new(55, 61, 74);
    public static readonly BaseColor Lime = new(184, 240, 74);
    public static readonly BaseColor LimeDeep = new(74, 110, 10);
    public static readonly BaseColor Muted = new(110, 117, 130);
    public static readonly BaseColor Faint = new(156, 163, 175);
    public static readonly BaseColor Line = new(228, 231, 236);
    public static readonly BaseColor Soft = new(245, 247, 250);
    public static readonly BaseColor Purple = new(124, 92, 255);
    public static readonly BaseColor Coral = new(255, 107, 94);
    public static readonly BaseColor Gold = new(255, 200, 61);
    public static readonly BaseColor White = new(255, 255, 255);

    /// <summary>
    /// Gets the store font in the given size, style and colour
    /// </summary>
    public static Font Font(string fontName, float size, int style, BaseColor color)
    {
        return FontFactory.GetFont(fontName, BaseFont.IDENTITY_H, true, size, style, color);
    }

    /// <summary>
    /// A thin strip of coloured blocks, used as a playful divider
    /// </summary>
    public static PdfPTable PixelStrip(int runDirection, float height = 4f)
    {
        var strip = new PdfPTable(1) { WidthPercentage = 100, RunDirection = runDirection, SpacingBefore = 0, SpacingAfter = 12 };
        strip.AddCell(new PdfPCell { Border = 0, Padding = 0, FixedHeight = height, CellEvent = new PdfStripBackground(height) });

        return strip;
    }
}

/// <summary>
/// Draws a rounded rectangle behind a table cell
/// </summary>
public partial class PdfRoundedBackground : IPdfPCellEvent
{
    private readonly BaseColor _fill;
    private readonly BaseColor _stroke;
    private readonly float _radius;
    private readonly float _inset;
    private readonly int _layer;

    /// <param name="onTop">Draw above the backgrounds of outer cells (for a shape inside another coloured shape)</param>
    public PdfRoundedBackground(BaseColor fill, float radius = 10f, BaseColor stroke = null, float inset = 0f, bool onTop = false)
    {
        _layer = onTop ? PdfPTable.LINECANVAS : PdfPTable.BACKGROUNDCANVAS;
        _fill = fill;
        _radius = radius;
        _stroke = stroke;
        _inset = inset;
    }

    public void CellLayout(PdfPCell cell, Rectangle position, PdfContentByte[] canvases)
    {
        var canvas = canvases[_layer];
        canvas.SaveState();
        canvas.RoundRectangle(position.Left + _inset, position.Bottom + _inset,
            position.Width - 2 * _inset, position.Height - 2 * _inset, _radius);
        canvas.SetColorFill(_fill);
        if (_stroke is null)
            canvas.Fill();
        else
        {
            canvas.SetColorStroke(_stroke);
            canvas.SetLineWidth(0.8f);
            canvas.FillStroke();
        }
        canvas.RestoreState();
    }
}

/// <summary>
/// Paints a row of coloured blocks across a cell
/// </summary>
public partial class PdfStripBackground : IPdfPCellEvent
{
    private readonly float _height;

    public PdfStripBackground(float height)
    {
        _height = height;
    }

    public void CellLayout(PdfPCell cell, Rectangle position, PdfContentByte[] canvases)
    {
        BaseColor[] colors = [PdfBrand.Lime, PdfBrand.Purple, PdfBrand.Coral, PdfBrand.Gold, PdfBrand.Lime, PdfBrand.Purple, PdfBrand.Coral, PdfBrand.Gold];
        var canvas = canvases[PdfPTable.BACKGROUNDCANVAS];
        var width = position.Width / colors.Length;
        var top = position.Top;
        canvas.SaveState();
        for (var i = 0; i < colors.Length; i++)
        {
            canvas.SetColorFill(colors[i]);
            canvas.Rectangle(position.Left + i * width, top - _height, width, _height);
            canvas.Fill();
        }
        canvas.RestoreState();
    }
}
