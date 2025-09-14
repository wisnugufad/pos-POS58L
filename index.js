const express = require("express");
const cors = require("cors");
const dayjs = require("dayjs");
const escpos = require("escpos");
const fs = require("fs");
const sharp = require("sharp");
const path = require("path");

escpos.USB = require("escpos-usb-fix");

const port = 3100;
const app = express();
app.use(express.static("public"));
app.use(cors()); // Izinkan semua origin
app.use(express.json());

// Endpoint cetak
app.post("/print", async (req, res) => {
  try {
    const device = new escpos.USB();
    const printer = new escpos.Printer(device);
    const printData = JSON.parse(fs.readFileSync("headerPrint.json", "utf8"));

    console.log(req.body);

    const date = dayjs(req.body.transaction_date || new Date()).format(
      "DD MMMM YYYY"
    );
    const time = req.body.transaction_time
      ? req.body.transaction_time
      : dayjs().format("HH:mm");

    device.open(async () => {
      for (const item of printData) {
        if (item.align) printer.align(item.align);
        if (item.size) printer.size(item.size[0], item.size[1]);
        printer.text(item.text);
      }
      printer.text("");
      printer.text(date + " " + time);
      printer.text("--------------------------------");
      printer.align("LT");
      let prn2 = "";
      let prn1 = "";
      let line = "";

      req.body.product.forEach((pr) => {
        prn2 = "";
        prn1 = pr.name.length > 21 ? pr.name.substring(0, 20) : pr.name;
        line =
          pr.qty.toString().padStart(2, " ") +
          " " +
          prn1.padEnd(22, " ") +
          pr.price.toString().padStart(7, " ");
        printer.text(line);
        if (pr.name.length > 21) {
          prn2 =
            pr.name.length > 40
              ? pr.name.substring(20, 38) + "..."
              : pr.name.substring(20, 40);
          // console.log();
          printer.text("   " + prn2);
        }
      });
      printer.text("--------------------------------");
      printer.align("RT");
      printer.size(0.5, 0.5);
      printer.text(
        "Sub Total " +
          formatIDR(req.body.sub_total).toString().padStart(12, " ")
      );
      printer.text(
        "Discount " +
          formatIDR(req.body.total - req.body.sub_total)
            .toString()
            .padStart(12, " ")
      );
      printer.style("B");
      printer.size(0.75, 0.75);
      printer.text(
        "Total " + formatIDR(req.body.total).toString().padStart(12, " ")
      );
      printer.style("NORMAL");
      printer.size(0.5, 0.5);
      printer.text(
        "Cash " + formatIDR(req.body.cash).toString().padStart(12, " ")
      );
      printer.text(
        "Carge " + formatIDR(req.body.charge).toString().padStart(12, " ")
      );
      printer.cut().close();
    });
    res.send("Struk berhasil dicetak");
  } catch (err) {
    console.error("Print error:", err);
    res.status(500).send("Gagal mencetak: " + err.message);
  }
});

app.listen(port, () => {
  console.log(`Web Printer UI running: http://localhost:${port}`);
});

function formatIDR(value) {
  if (typeof value !== "number") {
    value = parseFloat(value);
  }

  if (isNaN(value)) return "0";

  return value.toLocaleString("id-ID");
}
