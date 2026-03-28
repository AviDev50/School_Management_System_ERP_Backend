// Generate receipt HTML
export function generateReceiptHTML(data) {
  const receiptNumber = `RCP/${new Date(data.paid_on).getFullYear()}/${String(data.payment_id).padStart(6, "0")}`;
  const totalAmount =
    parseFloat(data.amount) + parseFloat(data.fine_amount || 0);

  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
  };

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Fee Receipt - ${receiptNumber}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      padding: 20px;
      background: #f5f5f5;
    }
    
    .receipt-container {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      border: 2px solid #333;
      padding: 30px;
    }
    
    .receipt-header {
      text-align: center;
      border-bottom: 2px solid #333;
      padding-bottom: 20px;
      margin-bottom: 20px;
    }
    
    .school-logo {
      width: 80px;
      height: 80px;
      margin: 0 auto 10px;
    }
    
    .school-name {
      font-size: 24px;
      font-weight: bold;
      color: #333;
      margin-bottom: 5px;
    }
    
    .school-address {
      font-size: 12px;
      color: #666;
      margin-bottom: 3px;
    }
    
    .receipt-title {
      font-size: 20px;
      font-weight: bold;
      text-align: center;
      background: #f0f0f0;
      padding: 10px;
      margin: 20px 0;
      border: 1px solid #ddd;
    }
    
    .receipt-info {
      display: flex;
      justify-content: space-between;
      margin-bottom: 20px;
      padding: 10px;
      background: #f9f9f9;
      border-left: 4px solid #4CAF50;
    }
    
    .info-label {
      font-weight: bold;
      color: #555;
    }
    
    .details-section {
      margin: 20px 0;
    }
    
    .section-title {
      font-size: 16px;
      font-weight: bold;
      color: #333;
      border-bottom: 1px solid #ddd;
      padding-bottom: 5px;
      margin-bottom: 10px;
    }
    
    .details-row {
      display: flex;
      padding: 8px 0;
      border-bottom: 1px dotted #ddd;
    }
    
    .details-row:last-child {
      border-bottom: none;
    }
    
    .details-label {
      flex: 0 0 200px;
      font-weight: 500;
      color: #555;
    }
    
    .details-value {
      flex: 1;
      color: #333;
    }
    
    .amount-section {
      margin: 20px 0;
      padding: 15px;
      background: #f0f8ff;
      border: 1px solid #4CAF50;
      border-radius: 5px;
    }
    
    .amount-row {
      display: flex;
      justify-content: space-between;
      padding: 5px 0;
      font-size: 14px;
    }
    
    .amount-total {
      display: flex;
      justify-content: space-between;
      padding: 10px 0;
      margin-top: 10px;
      border-top: 2px solid #333;
      font-size: 18px;
      font-weight: bold;
    }
    
    .status-badge {
      display: inline-block;
      padding: 5px 15px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: bold;
    }
    
    .status-success {
      background: #4CAF50;
      color: white;
    }
    
    .status-pending {
      background: #FF9800;
      color: white;
    }
    
    .footer {
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #ddd;
      text-align: center;
      font-size: 12px;
      color: #666;
    }
    
    .signature-section {
      display: flex;
      justify-content: space-between;
      margin-top: 40px;
      padding: 0 20px;
    }
    
    .signature-box {
      text-align: center;
    }
    
    .signature-line {
      width: 200px;
      border-top: 1px solid #333;
      margin-top: 50px;
      padding-top: 5px;
    }
    
    @media print {
      body {
        background: white;
        padding: 0;
      }
      
      .receipt-container {
        border: none;
        box-shadow: none;
      }
      
      .no-print {
        display: none;
      }
    }
  </style>
</head>
<body>
  <div class="receipt-container">
    <!-- Header -->
    <div class="receipt-header">
      <div class="school-name">${data.school_name || "School Name"}</div>
      <div class="school-address">${data.school_address || "School Address"}</div>
      <div class="school-address">Phone: ${data.school_phone || "N/A"} | Email: ${data.school_email || "N/A"}</div>
    </div>
    
    <!-- Title -->
    <div class="receipt-title">FEE PAYMENT RECEIPT</div>
    
    <!-- Receipt Info -->
    <div class="receipt-info">
      <div>
        <span class="info-label">Receipt No:</span> ${receiptNumber}
      </div>
      <div>
        <span class="info-label">Date:</span> ${formatDate(data.paid_on)}
      </div>
      <div>
        <span class="status-badge ${data.status === "success" ? "status-success" : "status-pending"}">
          ${data.status === "success" ? "✓ PAID" : "⏳ PENDING"}
        </span>
      </div>
    </div>
    
    <!-- Student Details -->
    <div class="details-section">
      <div class="section-title">Student Details</div>
      <div class="details-row">
        <div class="details-label">Name:</div>
        <div class="details-value">${data.student_name}</div>
      </div>
      <div class="details-row">
        <div class="details-label">Class:</div>
        <div class="details-value">${data.class_name}-${data.section_name}</div>
      </div>
      <div class="details-row">
        <div class="details-label">Admission No:</div>
        <div class="details-value">${data.admission_no}</div>
      </div>
    </div>
    
    <!-- Payment Details -->
    <div class="details-section">
      <div class="section-title">Payment Details</div>
      <div class="details-row">
        <div class="details-label">Fee Type:</div>
        <div class="details-value">${data.fee_head_name}</div>
      </div>
      ${
        data.installment_no
          ? `
      <div class="details-row">
        <div class="details-label">Installment:</div>
        <div class="details-value">#${data.installment_no} (Due: ${new Date(data.due_date).toLocaleDateString("en-IN")})</div>
      </div>
      `
          : ""
      }
      <div class="details-row">
        <div class="details-label">Academic Year:</div>
        <div class="details-value">${data.academic_year}</div>
      </div>
      <div class="details-row">
        <div class="details-label">Payment Mode:</div>
        <div class="details-value">${data.payment_mode.toUpperCase()}${data.transaction_ref ? ` (${data.transaction_ref})` : ""}</div>
      </div>
      ${
        data.cheque_number
          ? `
      <div class="details-row">
        <div class="details-label">Cheque Details:</div>
        <div class="details-value">No: ${data.cheque_number}, Bank: ${data.bank_name}, Date: ${new Date(data.cheque_date).toLocaleDateString("en-IN")}</div>
      </div>
      `
          : ""
      }
      ${
        data.remarks
          ? `
      <div class="details-row">
        <div class="details-label">Remarks:</div>
        <div class="details-value">${data.remarks}</div>
      </div>
      `
          : ""
      }
    </div>
    
    <!-- Amount Breakdown -->
    <div class="amount-section">
      <div class="amount-row">
        <span>Fee Amount:</span>
        <span>${formatCurrency(data.amount)}</span>
      </div>
      ${
        data.fine_amount > 0
          ? `
      <div class="amount-row">
        <span>Late Fee:</span>
        <span>${formatCurrency(data.fine_amount)}</span>
      </div>
      `
          : ""
      }
      <div class="amount-total">
        <span>Total Amount Paid:</span>
        <span>${formatCurrency(totalAmount)}</span>
      </div>
    </div>
    
    <!-- Signature Section -->
    <div class="signature-section">
      <div class="signature-box">
        <div class="signature-line">Student/Parent Signature</div>
      </div>
      <div class="signature-box">
        <div class="signature-line">Accountant Signature</div>
      </div>
    </div>
    
    <!-- Footer -->
    <div class="footer">
      <p>This is a computer-generated receipt and does not require a signature.</p>
      <p>For any queries, please contact: ${data.school_email || "accounts@school.com"}</p>
      <p style="margin-top: 10px; font-size: 10px;">Generated on: ${formatDate(new Date())}</p>
    </div>
  </div>
  
  <div class="no-print" style="text-align: center; margin-top: 20px;">
    <button onclick="window.print()" style="padding: 10px 30px; font-size: 16px; background: #4CAF50; color: white; border: none; border-radius: 5px; cursor: pointer;">
      🖨️ Print Receipt
    </button>
    <button onclick="window.close()" style="padding: 10px 30px; font-size: 16px; background: #666; color: white; border: none; border-radius: 5px; cursor: pointer; margin-left: 10px;">
      Close
    </button>
  </div>
</body>
</html>
  `;
}
