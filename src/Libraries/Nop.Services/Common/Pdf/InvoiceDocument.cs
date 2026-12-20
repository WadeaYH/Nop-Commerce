using System.ComponentModel;
using iTextSharp.text;
using iTextSharp.text.pdf;
using PdfRpt.Core.Contracts;
using PdfRpt.Core.Helper;
using PdfRpt.FluentInterface;

namespace Nop.Services.Common.Pdf;

/// <summary>
/// Represents the invoice document
/// </summary>
public partial class InvoiceDocument : PdfDocument<ProductItem>
{
    #region Utilities

    // ---- branded look (PixelKeys) ----

    protected virtual Font BrandFont(float size, int style = Font.NORMAL, BaseColor color = null)
    {
        return PdfBrand.Font(FontName, size, style, color ?? PdfBrand.Ink);
    }

    protected virtual string Text(string resourceKey, string fallback)
    {
        var value = GetResourceAsync(resourceKey, Language?.Id ?? 0).Result;
        return string.IsNullOrEmpty(value) || value.Equals(resourceKey, StringComparison.OrdinalIgnoreCase) ? fallback : value;
    }

    protected virtual int Start => Element.ALIGN_LEFT;

    protected virtual int End => Element.ALIGN_RIGHT;

    protected virtual PdfPCell TextCell(string text, Font font, int align = Element.ALIGN_LEFT, float paddingTop = 1, float paddingBottom = 1, int colspan = 1)
    {
        var cell = new PdfPCell(new Phrase(text ?? string.Empty, font))
        {
            Border = 0,
            HorizontalAlignment = align,
            VerticalAlignment = Element.ALIGN_MIDDLE,
            RunDirection = DocumentRunDirection,
            PaddingTop = paddingTop,
            PaddingBottom = paddingBottom,
            PaddingLeft = 0,
            PaddingRight = 0,
            Colspan = colspan
        };
        cell.SetLeading(0f, PdfDocumentHelper.RELATIVE_LEADING);

        return cell;
    }

    protected virtual PdfPCell CardCell(PdfPTable content, BaseColor fill, float padding = 14, BaseColor stroke = null, float radius = 12)
    {
        return new PdfPCell(content)
        {
            Border = 0,
            Padding = padding,
            RunDirection = DocumentRunDirection,
            CellEvent = new PdfRoundedBackground(fill, radius, stroke, 3)
        };
    }

    protected virtual PdfPTable Grid(int columns, float spacingAfter = 0)
    {
        return new PdfPTable(columns) { WidthPercentage = 100, RunDirection = DocumentRunDirection, SpacingAfter = spacingAfter };
    }

    protected virtual string LabelText<TLabel, TOut>(System.Linq.Expressions.Expression<Func<TLabel, TOut>> selector, params string[] args)
    {
        return LabelField(selector, BrandFont(9), Language, args).Content;
    }

    protected virtual PdfGrid CreateAdressesInfo()
    {
        var cards = PdfDocumentHelper.BuildPdfGrid(numColumns: 2, DocumentRunDirection);
        cards.SpacingAfter = 16;

        // who it's for
        var bill = Grid(1);
        bill.AddCell(TextCell(LabelText<InvoiceDocument, AddressItem>(x => x.BillingAddress).ToUpperInvariant(), BrandFont(7.5f, Font.BOLD, PdfBrand.Muted), Start, 0, 6));
        if (!string.IsNullOrEmpty(BillingAddress.Name))
            bill.AddCell(TextCell(BillingAddress.Name, BrandFont(12, Font.BOLD), Start, 0, 3));
        if (!string.IsNullOrEmpty(BillingAddress.Company))
            bill.AddCell(TextCell(BillingAddress.Company, BrandFont(9, Font.NORMAL, PdfBrand.InkSoft)));
        if (!string.IsNullOrEmpty(BillingAddress.AddressLine))
            bill.AddCell(TextCell(BillingAddress.AddressLine, BrandFont(9, Font.NORMAL, PdfBrand.InkSoft)));
        if (!string.IsNullOrEmpty(BillingAddress.Phone))
            bill.AddCell(TextCell(BillingAddress.Phone, BrandFont(9, Font.NORMAL, PdfBrand.InkSoft)));
        if (!string.IsNullOrEmpty(BillingAddress.VATNumber))
            bill.AddCell(TextCell($"{LabelText<AddressItem, string>(x => x.VATNumber)}: {BillingAddress.VATNumber}", BrandFont(9, Font.NORMAL, PdfBrand.InkSoft)));
        foreach (var value in BillingAddress.CustomValues)
            bill.AddCell(TextCell($"{value.Name}: {value.Value}", BrandFont(9, Font.NORMAL, PdfBrand.InkSoft)));
        cards.AddCell(CardCell(bill, PdfBrand.Soft));

        // how it was paid and delivered
        var info = Grid(2);
        info.SetWidths([2, 3]);
        info.AddCell(TextCell(Text("PixelKeys.Pdf.OrderDetails", Language?.Rtl == true ? "تفاصيل الطلب" : "Order details").ToUpperInvariant(), BrandFont(7.5f, Font.BOLD, PdfBrand.Muted), Start, 0, 6, colspan: 2));
        void Row(string label, string value)
        {
            if (string.IsNullOrEmpty(value))
                return;
            info.AddCell(TextCell(label, BrandFont(9, Font.NORMAL, PdfBrand.Muted), Start, 2, 2));
            info.AddCell(TextCell(value, BrandFont(9, Font.BOLD), Start, 2, 2));
        }
        Row(LabelText<AddressItem, string>(x => x.PaymentMethod), BillingAddress.PaymentMethod);
        var shippingMethod = ShippingAddress?.ShippingMethod;
        Row(LabelText<AddressItem, string>(x => x.ShippingMethod), string.IsNullOrEmpty(shippingMethod)
            ? Text("PixelKeys.Pdf.DigitalDelivery", Language?.Rtl == true ? "تسليم رقمي فوري" : "Instant digital delivery")
            : shippingMethod);
        Row(LabelText<InvoiceDocument, string>(x => x.OrderDateUser), OrderDateUser);
        cards.AddCell(CardCell(info, PdfBrand.Soft));

        // a real shipping address only when something is shipped
        if (!string.IsNullOrEmpty(shippingMethod) && !string.IsNullOrEmpty(ShippingAddress?.AddressLine))
        {
            var ship = Grid(1);
            ship.AddCell(TextCell(LabelText<InvoiceDocument, AddressItem>(x => x.ShippingAddress).ToUpperInvariant(), BrandFont(7.5f, Font.BOLD, PdfBrand.Muted), Start, 0, 6));
            ship.AddCell(TextCell(ShippingAddress.Name, BrandFont(10, Font.BOLD)));
            ship.AddCell(TextCell(ShippingAddress.AddressLine, BrandFont(9, Font.NORMAL, PdfBrand.InkSoft)));
            var shipCell = CardCell(ship, PdfBrand.Soft);
            shipCell.Colspan = 2;
            cards.AddCell(shipCell);
        }

        return cards;
    }

    protected virtual PdfGrid CreateInvoiceHeader()
    {
        var wrapper = PdfDocumentHelper.BuildPdfGrid(numColumns: 1, DocumentRunDirection);
        wrapper.SpacingAfter = 0;

        // dark band: logo on one side, big INVOICE and the order pill on the other
        var band = Grid(2);
        band.SetWidths([5, 4]);

        var brand = new PdfPCell { Border = 0, Padding = 0, PaddingTop = 4, VerticalAlignment = Element.ALIGN_MIDDLE, RunDirection = DocumentRunDirection };
        if (LogoData is not null)
        {
            var logo = PdfImageHelper.GetITextSharpImageFromByteArray(LogoData);
            logo.ScaleToFit(190f, 42f);
            var logoTable = Grid(1);
            logoTable.AddCell(new PdfPCell(logo, fit: false) { Border = 0, Padding = 0, HorizontalAlignment = Start, RunDirection = DocumentRunDirection });
            brand.AddElement(logoTable);
        }
        else
        {
            var mark = Grid(1);
            mark.AddCell(TextCell(Text("PixelKeys.Pdf.StoreName", "YOUR STORE"), BrandFont(18, Font.BOLD, PdfBrand.White), Start));
            brand.AddElement(mark);
        }
        if (!string.IsNullOrEmpty(StoreUrl))
        {
            var site = Grid(1);
            var host = StoreUrl.Replace("https://", string.Empty).Replace("http://", string.Empty);
            var link = new Anchor(host, BrandFont(8.5f, Font.NORMAL, PdfBrand.Lime)) { Reference = StoreUrl };
            site.AddCell(new PdfPCell(new Phrase(link)) { Border = 0, PaddingTop = 8, PaddingLeft = 0, PaddingRight = 0, HorizontalAlignment = Start, RunDirection = DocumentRunDirection });
            brand.AddElement(site);
        }
        band.AddCell(brand);

        var title = Grid(1);
        title.AddCell(TextCell(Text("PixelKeys.Pdf.Invoice", Language?.Rtl == true ? "فاتورة" : "INVOICE"), BrandFont(26, Font.BOLD, PdfBrand.White), End, 0, 4));
        var pill = new PdfPTable(1) { WidthPercentage = 62, HorizontalAlignment = End, RunDirection = DocumentRunDirection };
        pill.AddCell(new PdfPCell(new Phrase(LabelText<InvoiceDocument, string>(x => x.OrderNumberText, OrderNumberText), BrandFont(10, Font.BOLD)))
        {
            Border = 0,
            HorizontalAlignment = Element.ALIGN_CENTER,
            VerticalAlignment = Element.ALIGN_MIDDLE,
            PaddingTop = 4,
            PaddingBottom = 7,
            RunDirection = DocumentRunDirection,
            CellEvent = new PdfRoundedBackground(PdfBrand.Lime, 10, onTop: true)
        });
        title.AddCell(new PdfPCell(pill) { Border = 0, Padding = 0, PaddingTop = 4, HorizontalAlignment = End, RunDirection = DocumentRunDirection });
        band.AddCell(new PdfPCell(title) { Border = 0, Padding = 0, VerticalAlignment = Element.ALIGN_MIDDLE, RunDirection = DocumentRunDirection });

        wrapper.AddCell(new PdfPCell(band)
        {
            Border = 0,
            PaddingTop = 20,
            PaddingBottom = 20,
            PaddingLeft = 22,
            PaddingRight = 22,
            RunDirection = DocumentRunDirection,
            CellEvent = new PdfRoundedBackground(PdfBrand.Ink, 16)
        });
        wrapper.AddCell(new PdfPCell(PdfBrand.PixelStrip(DocumentRunDirection)) { Border = 0, Padding = 0, PaddingLeft = 30, PaddingRight = 30 });
        wrapper.AddCell(new PdfPCell(CreateAdressesInfo()) { Border = 0, Padding = 0, RunDirection = DocumentRunDirection });

        return wrapper;
    }

    protected virtual PdfGrid CreateFooter(FooterData footerData)
    {
        var footerTable = PdfDocumentHelper.BuildPdfGrid(numColumns: 2, DocumentRunDirection);

        footerTable.AddCell(new PdfPCell(PdfBrand.PixelStrip(DocumentRunDirection, 2f)) { Border = 0, Padding = 0, Colspan = 2 });

        var thanks = Text("PixelKeys.Pdf.Thanks", Language?.Rtl == true ? "شكراً لأنك تلعب معنا! رموزك في صفحة طلبك." : "Thanks for playing with us! Your codes are waiting on your order page.");
        footerTable.AddCell(TextCell(thanks, BrandFont(8.5f, Font.BOLD), Element.ALIGN_CENTER, 0, 4, colspan: 2));

        if (FooterTextColumn1.Any() || FooterTextColumn2.Any())
        {
            var footer1Table = PdfDocumentHelper.BuildPdfGrid(numColumns: 1, DocumentRunDirection);
            foreach (var line in FooterTextColumn1)
                footer1Table.AddCell(TextCell(line, BrandFont(7.5f, Font.NORMAL, PdfBrand.Muted)));

            var footer2Table = PdfDocumentHelper.BuildPdfGrid(numColumns: 1, DocumentRunDirection);
            foreach (var line in FooterTextColumn2)
                footer2Table.AddCell(TextCell(line, BrandFont(7.5f, Font.NORMAL, PdfBrand.Muted)));

            footerTable.AddCell(PdfDocumentHelper.BuildPdfPCell(footer1Table, DocumentRunDirection));
            footerTable.AddCell(PdfDocumentHelper.BuildPdfPCell(footer2Table, DocumentRunDirection));
        }

        footerTable.AddCell(TextCell($"{footerData.CurrentPageNumber}", BrandFont(7.5f, Font.NORMAL, PdfBrand.Faint), Element.ALIGN_CENTER, 2, 0, colspan: 2));

        return footerTable;
    }

    protected virtual PdfPTable CreateSummary()
    {
        var rows = Grid(2);
        rows.SetWidths([3, 2]);

        void Row(string label, string value, bool highlight = false)
        {
            if (string.IsNullOrEmpty(value))
                return;
            rows.AddCell(TextCell(label, BrandFont(9.5f, Font.NORMAL, highlight ? PdfBrand.LimeDeep : PdfBrand.Muted), Start, 4, 4));
            rows.AddCell(TextCell(value, BrandFont(9.5f, Font.BOLD, highlight ? PdfBrand.LimeDeep : PdfBrand.Ink), End, 4, 4));
        }
        void Line(string text)
        {
            if (!string.IsNullOrEmpty(text))
                rows.AddCell(TextCell(text, BrandFont(8.5f, Font.NORMAL, PdfBrand.Muted), Start, 2, 2, colspan: 2));
        }

        Row(LabelText<InvoiceTotals, string>(x => x.SubTotal), Totals.SubTotal);
        Row(LabelText<InvoiceTotals, string>(x => x.Discount), Totals.Discount, highlight: true);
        Row(LabelText<InvoiceTotals, string>(x => x.Shipping), Totals.Shipping);
        Row(LabelText<InvoiceTotals, string>(x => x.PaymentMethodAdditionalFee), Totals.PaymentMethodAdditionalFee);
        Row(LabelText<InvoiceTotals, string>(x => x.Tax), Totals.Tax);
        foreach (var rate in Totals.TaxRates)
            Line(rate);
        foreach (var card in Totals.GiftCards)
            Line(card);
        Row(LabelText<InvoiceTotals, string>(x => x.RewardPoints), Totals.RewardPoints);

        var summary = Grid(1);
        summary.AddCell(new PdfPCell(rows) { Border = 0, Padding = 0, PaddingLeft = 4, PaddingRight = 4, PaddingBottom = 6, RunDirection = DocumentRunDirection });

        if (!string.IsNullOrEmpty(Totals.OrderTotal))
        {
            var total = Grid(2);
            total.SetWidths([1, 1]);
            total.AddCell(TextCell(LabelText<InvoiceTotals, string>(x => x.OrderTotal), BrandFont(10, Font.BOLD), Start));
            total.AddCell(TextCell(Totals.OrderTotal, BrandFont(15, Font.BOLD), End));
            summary.AddCell(new PdfPCell(total)
            {
                Border = 0,
                PaddingTop = 8,
                PaddingBottom = 12,
                PaddingLeft = 14,
                PaddingRight = 14,
                RunDirection = DocumentRunDirection,
                CellEvent = new PdfRoundedBackground(PdfBrand.Lime, 12)
            });
        }

        return summary;
    }

    protected virtual PdfGrid CreateCheckoutAttributes()
    {
        var attributesData = PdfDocumentHelper.BuildPdfGrid(numColumns: 1, DocumentRunDirection);

        if (!string.IsNullOrEmpty(CheckoutAttributes))
            attributesData.AddCell(TextCell(CheckoutAttributes, BrandFont(9, Font.NORMAL, PdfBrand.InkSoft)));

        return attributesData;
    }

    /// <summary>
    /// Digital codes are saved as order notes in the form "Code | product name | PIX-XXXX-XXXX-XXXX"
    /// </summary>
    protected static bool IsCodeNote(string note) => note?.TrimStart().StartsWith("Code |", StringComparison.Ordinal) == true;

    /// <summary>
    /// "Your codes": one dark card per code with the code on a lime label, like the order page and the email
    /// </summary>
    protected virtual PdfGrid CreateCodes()
    {
        var codesTable = PdfDocumentHelper.BuildPdfGrid(numColumns: 1, DocumentRunDirection);
        var codes = (OrderNotes ?? new List<(string, string)>())
            .Where(n => IsCodeNote(n.Item2))
            .Select(n => n.Item2.Split('|'))
            .Where(p => p.Length >= 3)
            .Select(p => (Name: p[1].Trim(), Code: p[^1].Trim()))
            .Reverse() // notes come newest first; show codes in the order they were bought
            .ToList();
        if (!codes.Any())
            return codesTable;

        codesTable.SpacingBefore = 16;
        var rtl = Language?.Rtl == true;
        codesTable.AddCell(TextCell(Text("PixelKeys.Pdf.YourCodes", rtl ? "رموزك" : "Your codes").ToUpperInvariant(), BrandFont(7.5f, Font.BOLD, PdfBrand.Muted), Start, 0, 6));

        foreach (var (name, code) in codes)
        {
            var row = Grid(2);
            row.SetWidths(rtl ? [2.2f, 3] : [3, 2.2f]);
            row.AddCell(TextCell(name, BrandFont(10, Font.BOLD, PdfBrand.White), Start, 2, 2));
            var label = Grid(1);
            label.AddCell(TextCell(code, BrandFont(11, Font.BOLD, PdfBrand.Ink), Element.ALIGN_CENTER, 1, 2));
            row.AddCell(new PdfPCell(label)
            {
                Border = 0,
                Padding = 7,
                RunDirection = PdfWriter.RUN_DIRECTION_LTR,
                VerticalAlignment = Element.ALIGN_MIDDLE,
                CellEvent = new PdfRoundedBackground(PdfBrand.Lime, 7, null, 0)
            });
            var card = CardCell(row, PdfBrand.Ink, 11);
            card.PaddingBottom = 11;
            codesTable.AddCell(card);
            codesTable.AddCell(new PdfPCell(new Phrase(" ", BrandFont(3))) { Border = 0, FixedHeight = 6 });
        }

        codesTable.AddCell(TextCell(Text("PixelKeys.Pdf.CodesHint", rtl
                ? "فعّل كل رمز في منصته (Steam أو Xbox أو التطبيق). الرموز محفوظة أيضاً في صفحة طلبك."
                : "Redeem each code on its platform (Steam, Xbox or the app). They're also saved on your order page."),
            BrandFont(8.5f, Font.NORMAL, PdfBrand.Muted), Start, 2, 0));

        return codesTable;
    }

    protected virtual PdfGrid CreateOrderNotes()
    {
        var notesTable = PdfDocumentHelper.BuildPdfGrid(numColumns: 2, DocumentRunDirection);
        var notes = OrderNotes?.Where(n => !IsCodeNote(n.Item2)).ToList();

        if (notes?.Any() != true)
            return notesTable;

        notesTable.SetWidths([2, 5]);
        notesTable.SpacingBefore = 14;

        notesTable.AddCell(TextCell(LabelText<InvoiceDocument, List<(string, string)>>(invoice => invoice.OrderNotes).ToUpperInvariant(), BrandFont(7.5f, Font.BOLD, PdfBrand.Muted), Start, 0, 6, colspan: 2));

        foreach (var (date, note) in notes)
        {
            notesTable.AddCell(TextCell(Language.Rtl ? date.FixWeakCharacters() : date, BrandFont(8.5f, Font.NORMAL, PdfBrand.Muted), Start, 3, 3));
            notesTable.AddCell(TextCell(note, BrandFont(9, Font.NORMAL, PdfBrand.InkSoft), Start, 3, 3));
        }

        return notesTable;
    }

    protected override void ConfigureProductColumn(ColumnAttributesBuilder column, System.Linq.Expressions.Expression<Func<ProductItem, object>> propertyExpression, int width = 1, bool printProductAttributes = false)
    {
        var isName = printProductAttributes;
        column.PropertyName(propertyExpression);
        column.CellsHorizontalAlignment(HorizontalAlignment.Left);
        column.IsVisible(true);
        column.Width(width);
        column.HeaderCell(LabelField(propertyExpression, BrandFont(8, Font.BOLD, PdfBrand.Lime), Language).Content.ToUpperInvariant(), horizontalAlignment: isName ? HorizontalAlignment.Left : HorizontalAlignment.Right);

        column.ColumnItemsTemplate(itemsTemplate =>
        {
            itemsTemplate.InlineField(inlineField =>
            {
                inlineField.RenderCell(cellData =>
                {
                    var table = Grid(1);
                    var data = cellData.Attributes.RowData.TableRowData;
                    var text = data.GetSafeStringValueOf(propertyExpression);

                    table.AddCell(TextCell(text, isName ? BrandFont(10, Font.BOLD) : BrandFont(9.5f, Font.NORMAL, PdfBrand.InkSoft), isName ? Start : End));

                    if (printProductAttributes)
                    {
                        var productAttributes = (List<string>)data.GetValueOf((ProductItem x) => x.ProductAttributes);
                        foreach (var pa in productAttributes)
                            table.AddCell(TextCell(pa, BrandFont(8, Font.ITALIC, PdfBrand.Muted), Start));
                    }

                    return new PdfPCell(table)
                    {
                        RunDirection = DocumentRunDirection,
                        Border = Rectangle.BOTTOM_BORDER,
                        BorderWidthBottom = 0.8f,
                        BorderColorBottom = PdfBrand.Line,
                        PaddingTop = 9,
                        PaddingBottom = 9,
                        PaddingLeft = 8,
                        PaddingRight = 8,
                        MinimumHeight = 30,
                        VerticalAlignment = Element.ALIGN_MIDDLE
                    };
                });
            });
        });
    }

    #endregion

    #region Methods

    /// <summary>
    /// Generate the invoice
    /// </summary>
    /// <param name="pdfStreamOutput">Stream for PDF output</param>
    public override void Generate(Stream pdfStreamOutput)
    {
        Document
            .MainTablePreferences(table =>
            {
                table.ColumnsWidthsType(TableColumnWidthType.Relative);
            })
            .MainTableDataSource(dataSource =>
            {
                dataSource.StronglyTypedList(Products);
            })
            .PagesFooter(footer =>
            {
                footer.InlineFooter(inlineFooter =>
                {
                    inlineFooter.FooterProperties(new FooterBasicProperties
                    {
                        PdfFont = footer.PdfFont,
                        HorizontalAlignment = HorizontalAlignment.Center,
                        RunDirection = Language.Rtl ? PdfRunDirection.RightToLeft : PdfRunDirection.LeftToRight
                    });
                    inlineFooter.AddPageFooter(data => CreateFooter(data));
                });
            })
            .MainTableColumns(columns =>
            {
                columns.AddColumn(column => ConfigureProductColumn(column, p => p.Name, width: 10, printProductAttributes: true));
                if (ShowSkuInProductList)
                    columns.AddColumn(column => ConfigureProductColumn(column, p => p.Sku, width: 3));
                if (ShowVendorInProductList)
                    columns.AddColumn(column => ConfigureProductColumn(column, p => p.VendorName, width: 3));
                columns.AddColumn(column => ConfigureProductColumn(column, p => p.Price, width: 3));
                columns.AddColumn(column => ConfigureProductColumn(column, p => p.Quantity, width: 2));
                columns.AddColumn(column => ConfigureProductColumn(column, p => p.Total, width: 3));
            })
            .MainTableEvents(events =>
            {
                events.CellCreated(args =>
                {
                    if (args.CellType != CellType.HeaderCell)
                        return;
                    args.Cell.BasicProperties.BackgroundColor = PdfBrand.Ink;
                    args.Cell.BasicProperties.FontColor = PdfBrand.Lime;
                    args.Cell.BasicProperties.BorderColor = PdfBrand.Ink;
                    args.Cell.BasicProperties.PaddingTop = 7;
                    args.Cell.BasicProperties.PaddingBottom = 9;
                    args.Cell.BasicProperties.PaddingLeft = 8;
                    args.Cell.BasicProperties.PaddingRight = 8;
                });
                events.MainTableCreated(events =>
                {
                    //add to body, since adding hyperlinks to document header is not allowed
                    events.PdfDoc.Add(CreateInvoiceHeader());
                });
                events.MainTableAdded(events =>
                {
                    var summaryTable = PdfDocumentHelper.BuildPdfGrid(numColumns: 5, DocumentRunDirection);
                    summaryTable.SpacingBefore = 14;
                    summaryTable.AddCell(new PdfPCell(CreateCheckoutAttributes()) { Colspan = 3, Border = 0, Padding = 0, PaddingRight = 10, RunDirection = DocumentRunDirection });
                    summaryTable.AddCell(new PdfPCell(CreateSummary()) { Colspan = 2, Border = 0, Padding = 0, RunDirection = DocumentRunDirection });

                    events.PdfDoc.Add(summaryTable);
                    events.PdfDoc.Add(CreateCodes());
                    events.PdfDoc.Add(CreateOrderNotes());
                });
            })
            .Generate(builder => builder.AsPdfStream(pdfStreamOutput, closeStream: false));
    }

    #endregion

    #region Properties

    /// <summary>
    /// Gets or sets the logo binary
    /// </summary>
    public byte[] LogoData { get; set; }

    /// <summary>
    /// Gets or sets the date and time of order creation
    /// </summary>
    [DisplayName("Pdf.OrderDate")]
    public required string OrderDateUser { get; init; }

    /// <summary>
    /// Gets or sets the order number
    /// </summary>
    [DisplayName("Pdf.Order")]
    public required string OrderNumberText { get; init; }

    /// <summary>
    /// Gets or sets store location
    /// </summary>
    public string StoreUrl { get; init; }

    /// <summary>
    /// Gets or sets the billing address
    /// </summary>
    [DisplayName("Pdf.BillingInformation")]
    public required AddressItem BillingAddress { get; init; }

    /// <summary>
    /// Gets or sets the shipping address
    /// </summary>
    [DisplayName("Pdf.ShippingInformation")]
    public AddressItem ShippingAddress { get; init; }

    /// <summary>
    /// Gets or sets a value indicating whether to display product SKU in the invoice document
    /// </summary>
    public bool ShowSkuInProductList { get; set; }

    /// <summary>
    /// Gets or sets a value indicating whether to display vendor name in the invoice document
    /// </summary>
    public bool ShowVendorInProductList { get; set; }

    /// <summary>
    /// Gets or sets the checkout attribute description
    /// </summary>
    public string CheckoutAttributes { get; set; }

    /// <summary>
    /// Gets or sets order totals
    /// </summary>
    public InvoiceTotals Totals { get; set; } = new();

    /// <summary>
    /// Gets or sets order notes
    /// </summary>
    [DisplayName("Pdf.OrderNotes")]
    public List<(string, string)> OrderNotes { get; set; }

    /// <summary>
    /// Gets or sets the text that will appear at the bottom of invoice (column 1)
    /// </summary>
    public List<string> FooterTextColumn1 { get; set; } = new();

    /// <summary>
    /// Gets or sets the text that will appear at the bottom of invoice (column 2)
    /// </summary>
    public List<string> FooterTextColumn2 { get; set; } = new();

    #endregion
}