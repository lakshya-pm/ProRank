// Made-up shops for demonstrations. No real shop, person or phone number is used, and prices are only samples.
export const DEMO_SHOPS = [
    {
        name: "Sample Dry Fruit House", localName: "सॅम्पल ड्राय फ्रूट हाउस", category: "Dry fruits & spices", signColor: "maroon",
        sellsAs: "BOTH", minOrder: "5 kg", shopNumber: "101", lane: "Dry fruit lane", languages: ["Hindi", "Marathi", "Gujarati"],
        description: "Almonds, cashews, figs and saffron, sold loose or in gift boxes. Family packs for weddings and Diwali are made to order.",
        products: [["California almonds", 900, "kg"], ["Cashews W320", 1050, "kg"], ["Afghan figs", 1400, "kg"], ["Kashmiri saffron", 350, "gram"], ["Walnut kernels", 1300, "kg"], ["Dry fruit gift box"]],
    },
    {
        name: "Example Masala Store", localName: "उदाहरण मसाला स्टोर", category: "Dry fruits & spices", signColor: "red",
        sellsAs: "BOTH", minOrder: "2 kg", shopNumber: "118", lane: "Dry fruit lane", languages: ["Hindi", "Marathi"],
        description: "Whole and ground spices, with garam masala and goda masala ground fresh each week.",
        products: [["Garam masala", 640, "kg"], ["Goda masala", 720, "kg"], ["Green cardamom", 2800, "kg"], ["Kashmiri chilli powder", 520, "kg"], ["Turmeric powder", 240, "kg"]],
    },
    {
        name: "Demo Bake Supplies", localName: null, category: "Bakery & cake supplies", signColor: "blue",
        sellsAs: "BOTH", minOrder: "₹2,000", shopNumber: "212", lane: "Near the main gate", languages: ["Hindi", "English"],
        description: "Moulds, boxes, cooking chocolate and colours for home bakers and cake shops.",
        products: [["Dark compound chocolate", 260, "500 g"], ["Cake box 8 inch", 14, "piece"], ["Silicone mould", 180, "piece"], ["Fondant white", 210, "kg"], ["Edible gold dust", 90, "bottle"]],
    },
    {
        name: "Sample Fruit Stall", localName: "नमूना फल भंडार", category: "Fruits & vegetables", signColor: "green",
        sellsAs: "RETAIL", shopNumber: "24", lane: "Fruit section", languages: ["Hindi", "Marathi"],
        description: "Seasonal Indian fruit and a few imported ones, with baskets packed for gifting.",
        products: [["Strawberries", 120, "box"], ["Nagpur oranges", 110, "kg"], ["Dragon fruit", 90, "piece"], ["Avocado", 80, "piece"], ["Fruit gift basket"]],
    },
    {
        name: "Example Toy Corner", localName: null, category: "Toys & party supplies", signColor: "mustard",
        sellsAs: "BOTH", minOrder: "1 carton", shopNumber: "307", lane: "Toy lane", languages: ["Hindi", "English", "Urdu"],
        description: "Toys, return gifts and birthday decorations, with lower prices for full cartons.",
        products: [["Balloon pack of 50", 120, "pack"], ["Return gift set", 60, "piece"], ["Remote control car", 550, "piece"], ["Birthday banner", 40, "piece"]],
    },
    {
        name: "Demo Beauty Mart", localName: "डेमो ब्यूटी मार्ट", category: "Cosmetics & perfumes", signColor: "maroon",
        sellsAs: "BOTH", minOrder: "₹3,000", shopNumber: "415", lane: "Cosmetics lane", languages: ["Hindi", "English", "Gujarati"],
        description: "Make-up, hair care and attar for shoppers and beauty parlours.",
        products: [["Rose attar", 250, "12 ml"], ["Make-up brush set", 320, "set"], ["Nail polish", 45, "piece"], ["Bridal bangle box", 380, "piece"]],
    },
];
