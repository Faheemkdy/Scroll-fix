import { NextResponse } from 'next/server';
import { Resend } from 'resend';

// Initialize Resend with your API key
// Make sure to add RESEND_API_KEY to your Vercel Environment Variables
const resend = new Resend(process.env.RESEND_API_KEY || 're_mock_key_for_local_dev');

export async function POST(req: Request) {
  try {
    // 1. Basic Security: Check Origin/Referer
    const origin = req.headers.get('origin');
    const host = req.headers.get('host');
    
    // In production, you'd want to be more strict here
    // For now, let's just ensure it's not a direct curl request without headers
    if (!origin && !host?.includes('localhost') && !host?.includes('127.0.0.1')) {
       return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { action, booking, status } = await req.json();

    // 2. Validate essential fields to prevent malformed data injection
    if (!action || !booking) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (!process.env.RESEND_API_KEY) {
      console.warn("RESEND_API_KEY is missing. Email skipped.");
      return NextResponse.json({ success: true, mocked: true });
    }

    if (action === 'NEW_BOOKING') {
      // 1. Notify Admin about the new booking
      await resend.emails.send({
        from: 'PCFIX Notifications <onboarding@resend.dev>', // Use verified domain later
        to: 'pcfixmkm@gmail.com',
        subject: `New Booking Request: ${booking.service_needed}`,
        html: `
          <h2>New Booking Details</h2>
          <p><strong>Name:</strong> ${booking.full_name}</p>
          <p><strong>Phone:</strong> ${booking.phone_number}</p>
          <p><strong>Email:</strong> ${booking.email}</p>
          <p><strong>Device:</strong> ${booking.device_type}</p>
          <p><strong>Service:</strong> ${booking.service_needed}</p>
          <p><strong>Issue:</strong> ${booking.complaint_description}</p>
          <p><strong>Schedule:</strong> ${booking.preferred_date} at ${booking.preferred_time_slot}</p>
          <p><strong>Address:</strong> ${booking.address}</p>
          <p><strong>Pickup Requested:</strong> ${booking.pickup_needed ? 'Yes' : 'No'}</p>
        `,
      });

      // 2. If Pickup Requested, Notify User
      if (booking.pickup_needed && booking.email) {
        await resend.emails.send({
          from: 'PCFIX Support <onboarding@resend.dev>', 
          to: booking.email,
          subject: `Your PCFIX Device Pickup Request`,
          html: `
            <h2>Pickup Request Received!</h2>
            <p>Hi ${booking.full_name},</p>
            <p>We have received your request for device pickup for your ${booking.device_type}.</p>
            <p>Our team will contact you shortly at ${booking.phone_number} to arrange the collection from:</p>
            <p><em>${booking.address}</em></p>
            <br/>
            <p>Thank you for choosing PCFIX IT Solutions!</p>
          `,
        });
      }
    } else if (action === 'STATUS_UPDATE') {
      // 3. Notify User on Status Update
      if (booking.email) {
        await resend.emails.send({
          from: 'PCFIX Support <onboarding@resend.dev>', 
          to: booking.email,
          subject: `Booking Status Update: ${status}`,
          html: `
            <h2>Booking Status Updated</h2>
            <p>Hi ${booking.full_name},</p>
            <p>The status of your booking for <strong>${booking.service_needed}</strong> has been updated to:</p>
            <h3 style="color: #7B2FBE;">${status}</h3>
            <br/>
            <p>If you have any questions, feel free to contact our support team.</p>
            <p>Thank you,<br/>PCFIX IT Solutions</p>
          `,
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Email API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
