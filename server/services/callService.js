const twilio = require('twilio');
if (!process.env.VERCEL) require('dotenv').config();

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const fromNumber = process.env.TWILIO_PHONE_NUMBER;

// Initialize Twilio Client (only if credentials exist, else fail gracefully or let it throw later)
let client;
try {
    if (accountSid && authToken) {
        client = twilio(accountSid, authToken);
    }
} catch (e) {
    console.error('Twilio init error:', e);
}

// Voice Message Templates (Plain Text with GRIET)
const templates = {
    telugu: (studentName, rollNumber, className, section, date, subject) =>
        `నమస్కారం. ఇది GRIET కాలేజీ నుండి. మీ అబ్బాయి లేదా అమ్మాయి ${studentName}, రోల్ నంబర్ ${rollNumber}, ఈ రోజు ${date} నాడు కాలేజీకి హాజరు కాలేదు. దయచేసి గమనించగలరు. ధన్యవాదాలు.`,

    english: (studentName, rollNumber, className, section, date, subject) =>
        `Hello. This is a call from Gokaraju College. Your ward ${studentName}, roll number ${rollNumber}, was absent today, ${date}. Please take note. Thank you.`
};

/**
 * Makes a single call attempt using Twilio.
 */
async function makeCall(to, studentInfo, language = 'telugu') {
    if (!client) throw new Error('Twilio client not initialized (check .env)');

    try {
        // Helper to escape XML characters
        const escapeXml = (unsafe) => {
            return unsafe.toString().replace(/[<>&'"]/g, function (c) {
                switch (c) {
                    case '<': return '&lt;';
                    case '>': return '&gt;';
                    case '&': return '&amp;';
                    case '\'': return '&apos;';
                    case '"': return '&quot;';
                }
            });
        };

        // Helper to Title Case
        const toTitleCase = (str) => {
            return str.replace(/\w\S*/g, (txt) => {
                return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase();
            });
        };

        // Prepare Data
        // Convert Name to Title Case to prevent TTS from spelling it out (A-L-L-A-M)
        const rawName = studentInfo.name || 'Student';
        const titleCaseName = toTitleCase(rawName);

        const safeName = escapeXml(titleCaseName);
        const safeRoll = escapeXml(studentInfo.rollNumber || 'Unknown');
        const safeDate = escapeXml(studentInfo.date || 'Today');

        // English Message (Indian Accent)
        const msgEnglish = templates.english(safeName, safeRoll, '', '', safeDate, '');

        // Telugu Message
        const msgTelugu = templates.telugu(safeName, safeRoll, '', '', safeDate, '');

        // TwiML with Two Voices
        const twiml = `
        <Response>
            <Say voice="Google.en-IN-Standard-D">${msgEnglish}</Say>
            <Pause length="1"/>
            <Say voice="Google.te-IN-Standard-A">${msgTelugu}</Say>
        </Response>`;

        const call = await client.calls.create({
            twiml: twiml,
            to: to,
            from: fromNumber
        });

        console.log(`Twilio Call initiated to ${to}. SID: ${call.sid}`);
        return call.sid;
    } catch (error) {
        console.error(`Error making Twilio call to ${to}:`, error.message);
        throw error;
    }
}

/**
 * Makes a call with retry logic.
 */
async function makeCallWithRetry(to, studentInfo, language = 'telugu', maxRetries = 3) {
    const delays = [0, 30000, 60000];

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            if (attempt > 1) {
                const delay = delays[attempt - 1] || 60000;
                console.log(`Waiting ${delay / 1000}s before retry attempt ${attempt}...`);
                await new Promise(resolve => setTimeout(resolve, delay));
            }

            console.log(`Attempt ${attempt} calling ${to} via Twilio...`);
            const callSid = await makeCall(to, studentInfo, language);
            return { success: true, callSid, attempts: attempt };

        } catch (error) {
            console.error(`Attempt ${attempt} failed: ${error.message}`);
            // Check for specific Twilio errors (e.g., unverified number 21217)
            if (error.code === 21217) {
                console.error('Aborting retries for unverified number.');
                return { success: false, error: 'Unverified Number (Trial Account)', attempts: attempt };
            }

            if (attempt === maxRetries) {
                return { success: false, error: error.message, attempts: attempt };
            }
        }
    }
}

module.exports = { makeCall, makeCallWithRetry };
