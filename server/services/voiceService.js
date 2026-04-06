const axios = require('axios');
const FormData = require('form-data'); // Axio handles form data better with this or URLSearchParams

const makeCall = async (student, parent) => {
    const { EXOTEL_SID, EXOTEL_TOKEN, EXOTEL_SUBDOMAIN, EXOTEL_CALLER_ID } = process.env;

    if (!EXOTEL_SID || !EXOTEL_TOKEN || !EXOTEL_SUBDOMAIN) {
        console.warn('Voice Service: Missing Exotel Credentials in .env');
        return { status: 'failed', error: 'config_missing' };
    }

    try {
        console.log(`Voice Service: calling ${parent.phone} for student ${student.rollNumber}...`);

        // Exotel API expects form-urlencoded or multipart
        // From: Parent's number (The person to receive the call)
        // To: Your Exotel Number or Agent Number (Logic: We call parent, then connect them to something)
        // OR: From: Exotel Number, To: Parent Number?
        // Exotel logic: 'From' is dialled first. When picked up, 'To' is dialled.
        // So we put Parent Phone in 'From', and specific message/agent in 'To'.

        const url = `https://${EXOTEL_SUBDOMAIN}/v1/Accounts/${EXOTEL_SID}/Calls/connect.json`;

        const params = new URLSearchParams();
        params.append('From', parent.phone); // Call the parent
        params.append('To', EXOTEL_CALLER_ID); // Connect to this number/flow when they pick up
        params.append('CallerId', EXOTEL_CALLER_ID); // Number verified on Exotel Dashboard
        params.append('CallType', 'trans'); // Transactional

        const response = await axios.post(url, params, {
            auth: {
                username: EXOTEL_SID,
                password: EXOTEL_TOKEN
            },
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });

        console.log('Voice Service: API Response:', response.data);
        return {
            sid: response.data.Call.Sid,
            status: response.data.Call.Status
        };

    } catch (error) {
        console.error('Voice Service Error:', error.response ? error.response.data : error.message);
        return { status: 'failed', error: error.message };
    }
};

module.exports = { makeCall };
