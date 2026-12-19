// controllers/InvoiceController.js
const {
  Invoice,
  Allocation,
  Room,
  FeeStructure,
  Student,
} = require("../models");
const { Op } = require("sequelize");

async function generateInvoices(req, res) {
  try {
    const { target_month } = req.body; // e.g., "2026-10-01" (Must be the 1st of the month)

    if (!target_month || new Date(target_month).getDate() !== 1) {
      return res
        .status(400)
        .json({
          error:
            "target_month must be the first day of the month (e.g., YYYY-MM-01)",
        });
    }

    const monthStart = new Date(target_month);

    // Find all active allocations for this month
    const activeAllocations = await Allocation.findAll({
      where: {
        status: "active", // Modify based on how you track active occupancies
      },
      include: [{ model: Student }, { model: Room }],
    });

    let generatedCount = 0;
    let skippedCount = 0;

    for (const allocation of activeAllocations) {
      // Find the active fee structure for this room type at this date
      const feeStructure = await FeeStructure.findOne({
        where: {
          room_type: allocation.Room.room_type,
          effective_from: { [Op.lte]: monthStart },
          [Op.or]: [
            { effective_to: { [Op.gte]: monthStart } },
            { effective_to: null },
          ],
        },
        order: [["effective_from", "DESC"]],
      });

      if (!feeStructure) {
        continue; // Skip if no pricing exists for this room type
      }

      const invoiceNumber = `INV-${allocation.student_id}-${monthStart.getTime()}`;

      try {
        // Attempt to insert the invoice. The unique key on (student_id, billing_month)
        // ensures we never double-bill a student for the same month[cite: 2, 5].
        await Invoice.create({
          invoice_number: invoiceNumber,
          student_id: allocation.student_id,
          allocation_id: allocation.id,
          billing_month: target_month,
          issue_date: new Date(),
          due_date: new Date(new Date(target_month).setDate(10)), // Due on the 10th[cite: 1]
          total_amount: feeStructure.monthly_fee,
          paid_amount: 0.0,
          status: "unpaid",
        });
        generatedCount++;
      } catch (error) {
        if (error.name === "SequelizeUniqueConstraintError") {
          skippedCount++; // Invoice already exists, handle gracefully[cite: 5]
        } else {
          throw error;
        }
      }
    }

    res.status(200).json({
      message: "Billing cycle complete",
      generated: generatedCount,
      skipped_due_to_existing: skippedCount,
    });
  } catch (error) {
    res
      .status(500)
      .json({ error: "Failed to generate invoices", details: error.message });
  }
}

// controllers/InvoiceController.js
async function voidInvoice(req, res) {
  try {
    const invoice = await Invoice.findByPk(req.params.id);
    if (!invoice) {
      return res.status(404).json({ error: "Invoice not found" });
    }
    if (Number(invoice.paid_amount) > 0 || invoice.status === "paid") {
      return res
        .status(400)
        .json({ error: "Cannot void an invoice that has payments" });
    }
    await invoice.update({ status: "void" });
    return res.status(200).json({ message: "Invoice voided", invoice });
  } catch (error) {
    return res
      .status(500)
      .json({ error: "Failed to void invoice", details: error.message });
  }
}
// GET /api/v1/invoices
async function getInvoices(req, res) {
  try {
    const { student_id, status, billing_month } = req.query;
    const whereClause = {};

    // Ownership check: If logged in as a student, enforce their student_id
    if (req.user.role === "student") {
      const student = await Student.findOne({
        where: { user_id: req.user.id },
      });
      if (!student) {
        return res
          .status(404)
          .json({ error: "Student record not found for this user account" });
      }
      whereClause.student_id = student.id;
    } else if (student_id) {
      // Admins and Wardens can filter by any passed student_id
      whereClause.student_id = student_id;
    }

    if (status) whereClause.status = status;
    if (billing_month) whereClause.billing_month = billing_month;

    const invoices = await Invoice.findAll({
      where: whereClause,
      include: [{ model: Student, as: "student" }],
      order: [["billing_month", "DESC"]],
    });

    res.status(200).json(invoices);
  } catch (error) {
    res
      .status(500)
      .json({ error: "Failed to fetch invoices", details: error.message });
  }
}

module.exports = { generateInvoices, voidInvoice, getInvoices };
