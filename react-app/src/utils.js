// format a number as SAR
export function sar(amount) {
    return 'SAR ' + Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

//where the php api is
const API_URL = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/?$/, '/') : '';
const API = (API_URL || import.meta.env.BASE_URL) + 'api/';
const crossSite = API_URL !== '';
const extra = crossSite ? { credentials: 'include' } : {};

// read the json answer, throw the error message if there is one
async function readAnswer(response) {
    let data;
    try {
        data = await response.json();
    } catch {
        throw new Error('This page could not be loaded. Refresh to try again.');
    }
    if (!response.ok) {
        throw new Error(data.error ?? 'This page could not be loaded. Refresh to try again.');
    }
    return data;
}

//GET from the api
export async function getJson(file) {
    const response = await fetch(API + file, extra);
    return readAnswer(response);
}

// POST, PUT or DELETE to the api
export async function sendJson(file, method, body = {}) {
    let response;
    try {
        response = await fetch(API + file, {
            method,
            ...extra,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
    } catch {
        throw new Error('Not saved. Check your connection and try again.');
    }
    return readAnswer(response);
}
