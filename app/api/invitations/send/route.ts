import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { invitationId, clientName, clientEmail, clientPhone, courseName, inviteUrl, channel } =
      await request.json()

    console.log('=== NOTIFICACIÓN DE INVITACIÓN ===')
    console.log(`Canal: ${channel || 'email + whatsapp'}`)
    console.log(`Cliente: ${clientName} (${clientEmail} / ${clientPhone})`)
    console.log(`Curso: ${courseName}`)
    console.log(`Enlace de Asistencia: ${inviteUrl}`)
    console.log('=================================')

    // Optional Integration with Resend (Email)
    if (process.env.RESEND_API_KEY && !process.env.RESEND_API_KEY.includes('placeholder')) {
      // await resend.emails.send({ ... })
    }

    // Optional Integration with Twilio (WhatsApp)
    if (process.env.TWILIO_ACCOUNT_SID && !process.env.TWILIO_ACCOUNT_SID.includes('placeholder')) {
      // await twilio.messages.create({ ... })
    }

    return NextResponse.json({
      success: true,
      message: 'Invitación procesada correctamente',
      inviteUrl,
    })
  } catch (error: any) {
    console.error('Error enviando invitación:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Error interno' },
      { status: 500 }
    )
  }
}
