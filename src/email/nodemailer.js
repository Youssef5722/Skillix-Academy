import { createTransport } from "nodemailer";
import { htmlCode } from "./html.js";
import { signEmail } from "../utils/tokenGeneration.js";
export const sendEmail = async (options)=>{
    
// Create a test account or replace with real credentials.
const transporter = createTransport({
    service:'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    tls: {
      rejectUnauthorized: false // يسمح بالشهادات الذاتية فقط في التطوير
    }
});
// Wrap in an async IIFE so we can use await.
let emailToken = signEmail(options.email)

const info = await transporter.sendMail({
    from: `"Skillix academy" <${process.env.EMAIL_USER}>`,
    to: options.email,
    subject: "Verify Your Email",
    html: htmlCode(`http://localhost:5000/api/v1/user/verify/${emailToken}`), // HTML body
});

console.log("Message sent:", info.messageId);

} 