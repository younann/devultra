// Prints a new authenticator secret for the admin login
import crypto from 'node:crypto'

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const bits = [...crypto.randomBytes(20)].map((b) => b.toString(2).padStart(8, '0')).join('')
const secret = bits.match(/.{5}/g).map((b) => B32[parseInt(b, 2)]).join('')

console.log(`ADMIN_TOTP_SECRET=${secret}

Add it in Netlify, then in your authenticator app choose "enter a setup key":
  account: DevUltra admin   key: ${secret}   type: time based
Or open: otpauth://totp/DevUltra:admin?secret=${secret}&issuer=DevUltra`)
