import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export const dynamic = 'force-dynamic';

interface ContactBody {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ContactBody;
    const name = (body.name ?? '').trim();
    const email = (body.email ?? '').trim();
    const subject = (body.subject ?? '').trim();
    const message = (body.message ?? '').trim();

    if (name.length < 2) {
      return NextResponse.json(
        { error: 'Lütfen adınızı ve soyadınızı girin.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Lütfen geçerli bir e-posta adresi girin.' },
        { status: 400 }
      );
    }

    if (subject.length < 3) {
      return NextResponse.json(
        { error: 'Lütfen en az 3 karakterlik bir konu yazın.' },
        { status: 400 }
      );
    }

    if (message.length < 10) {
      return NextResponse.json(
        { error: 'Mesajınız en az 10 karakter olmalıdır.' },
        { status: 400 }
      );
    }

    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const smtpTo = process.env.SMTP_TO || smtpUser;

    if (!smtpUser || !smtpPass || !smtpTo) {
      return NextResponse.json(
        { error: 'SMTP e-posta servisi yapılandırılmamış.' },
        { status: 500 }
      );
    }

    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: `"VisionDevStudio İletişim" <${smtpUser}>`,
      to: smtpTo,
      replyTo: `"${name}" <${email}>`,
      subject: `[VisionDevStudio İletişim] ${subject}`,
      text: `Gönderen: ${name} (${email})\nKonu: ${subject}\n\nMesaj:\n${message}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e5e5; border-radius: 8px; overflow: hidden;">
          <div style="background: #0a0a0a; color: #ffffff; padding: 18px 24px; border-bottom: 3px solid #b11226;">
            <strong style="font-size: 16px;">VisionDevStudio — Yeni İletişim Mesajı</strong>
          </div>
          <div style="padding: 20px 24px; color: #111111; line-height: 1.6;">
            <p style="margin: 0 0 8px;"><strong>Gönderen:</strong> ${name.replace(/</g, '&lt;')}</p>
            <p style="margin: 0 0 8px;"><strong>E-posta:</strong> ${email.replace(/</g, '&lt;')}</p>
            <p style="margin: 0 0 16px;"><strong>Konu:</strong> ${subject.replace(/</g, '&lt;')}</p>
            <div style="background: #f5f5f5; padding: 14px; border-radius: 6px; white-space: pre-wrap;">${message.replace(/</g, '&lt;')}</div>
          </div>
        </div>
      `,
    });

    return NextResponse.json({
      success: true,
      message: 'Mesajınız başarıyla gönderildi. En kısa sürede dönüş yapılacaktır.',
    });
  } catch (error) {
    console.error('POST /api/contact error:', error);
    return NextResponse.json(
      { error: 'E-posta gönderilirken bir hata oluştu.' },
      { status: 500 }
    );
  }
}
