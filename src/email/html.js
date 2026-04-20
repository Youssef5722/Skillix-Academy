export const htmlCode = (link) => {
    return`
    <head>
  <meta charset="UTF-8">
  <title>تأكيد البريد الإلكتروني - Skillix Academy</title>
  <style>
    body {
      font-family: 'Segoe UI', sans-serif;
      background-color: #f4f4f4;
      margin: 0;
      padding: 0;
    }
    .container {
      max-width: 600px;
      margin: auto;
      background-color: #ffffff;
      padding: 30px;
      border-radius: 8px;
      box-shadow: 0 0 10px rgba(0,0,0,0.1);
      direction: rtl;
    }
    .header {
      text-align: center;
      color: #2c3e50;
    }
    .button {
      display: block;
      width: fit-content;
      margin: 30px auto;
      padding: 12px 24px;
      background-color: #0078D4;
      color: white;
      text-decoration: none;
      border-radius: 6px;
      font-weight: bold;
    }
    .footer {
      text-align: center;
      font-size: 12px;
      color: #888;
      margin-top: 20px;
    }
  </style>
</head>
<body>
  <div class="container">
    <h2 class="header">مرحبًا بك في Skillix Academy!</h2>
    <p>شكرًا لتسجيلك معنا. قبل أن تبدأ رحلتك التعليمية، نحتاج منك تأكيد بريدك الإلكتروني.</p>
    <a href="${link}" class="button">تأكيد البريد الإلكتروني</a>
    <p>إذا لم تقم بإنشاء هذا الحساب، يمكنك تجاهل هذه الرسالة.</p>
    <div class="footer">
      © 2025 Skillix Academy. جميع الحقوق محفوظة.
    </div>
  </div>
</body>

    `
}