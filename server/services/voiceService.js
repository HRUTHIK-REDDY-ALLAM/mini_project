const twilio = require('twilio');

/**
 * Make a voice call to a parent using Twilio.
 * The call plays a text-to-speech message informing the parent
 * that their ward is absent from class.
 */
const makeCall = async (student, parent) => {
    const TWILIO_SID = process.env.TWILIO_ACCOUNT_SID;
    const TWILIO_TOKEN = process.env.TWILIO_AUTH_TOKEN;
    const TWILIO_PHONE = process.env.TWILIO_PHONE_NUMBER;

    if (!TWILIO_SID || !TWILIO_TOKEN || !TWILIO_PHONE) {
        console.warn('Voice Service: Missing Twilio credentials in .env');
        return { status: 'failed', error: 'Twilio credentials not configured' };
    }

    try {
        const client = twilio(TWILIO_SID, TWILIO_TOKEN);

        // Build TwiML message with student details
        const language = parent.language || 'en-US';
        const message = buildMessage(student, parent, language);

        console.log(`📞 Voice Service: Calling ${parent.phone} for ${student.name} (${student.rollNumber})`);
        console.log(`   Message: "${message}"`);

        // Use VoiceResponse to construct TwiML
        const VoiceResponse = twilio.twiml.VoiceResponse;
        const twiml = new VoiceResponse();

        // Greet and inform — repeat twice for clarity
        twiml.say({ voice: 'Polly.Aditi', language: 'en-IN' }, message);
        twiml.pause({ length: 1 });
        twiml.say({ voice: 'Polly.Aditi', language: 'en-IN' }, message);

        const call = await client.calls.create({
            twiml: twiml.toString(),
            to: parent.phone,
            from: TWILIO_PHONE,
        });

        console.log(`✅ Voice Service: Call initiated — SID: ${call.sid}, Status: ${call.status}`);

        return {
            sid: call.sid,
            status: call.status || 'queued',
        };

    } catch (error) {
        console.error('❌ Voice Service Error:', error.message);

        // Provide helpful error messages
        let errorMsg = error.message;
        if (error.code === 21608) {
            errorMsg = 'Twilio phone number not verified for this region';
        } else if (error.code === 21214) {
            errorMsg = `Invalid phone number: ${parent.phone}`;
        } else if (error.code === 21219) {
            errorMsg = `Phone number ${parent.phone} not verified (trial account)`;
        }

        return { status: 'failed', error: errorMsg };
    }
};

/**
 * Build the voice message based on student details.
 * Includes student name, roll number, and absence notification.
 */
function buildMessage(student, parent, language) {
    const studentName = student.name;
    const rollNumber = student.rollNumber;
    const parentName = parent.name || 'Parent';
    const today = new Date().toLocaleDateString('en-IN', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });

    return `Hello ${parentName}. This is an automated call from Gokaraju Rangaraju Institute of Engineering and Technology. ` +
        `We would like to inform you that your ward, ${studentName}, Roll Number ${rollNumber}, ` +
        `has been marked absent today, ${today}. ` +
        `Please contact the college administration for further details. Thank you.`;
}

module.exports = { makeCall };
