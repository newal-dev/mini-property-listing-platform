const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');

// Roles anyone can sign up for. ADMIN is never self-assigned: admins are created
// directly in the database, so a crafted request can't grant itself admin rights.
const SELF_SERVICE_ROLES = ['USER', 'OWNER'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function badRequest(message) {
    const error = new Error(message);
    error.statusCode = 400;
    return error;
}

function validateRegistration({ name, email, password, role }) {
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
        throw badRequest('Name must be between 2 and 100 characters');
    }
    if (typeof email !== 'string' || !EMAIL_PATTERN.test(email) || email.length > 254) {
        throw badRequest('Enter a valid email address');
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
        throw badRequest('Password must be between 8 and 72 characters');
    }
    if (role !== undefined && !SELF_SERVICE_ROLES.includes(role)) {
        throw badRequest('Role must be USER or OWNER');
    }
}

async function registerUser({ name, email, password, role }) {
    validateRegistration({ name, email, password, role });
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findFirst({ where: { email: { equals: normalizedEmail, mode: "insensitive" } } });
    if (existingUser) {
        const error = new Error('Email already in use');
        error.statusCode = 409;
        throw error;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
        data: { name: name.trim(), email: normalizedEmail, passwordHash, role: role || 'USER' },
    });

    return user;
}

async function loginUser({ email, password }) {
    if (typeof email !== 'string' || typeof password !== 'string') {
        throw badRequest('Email and password are required');
    }

    const user = await prisma.user.findFirst({
        // Case-insensitive, so accounts created before emails were lowercased still match.
        where: { email: { equals: email.trim(), mode: "insensitive" } },
    });
    // Compare against a dummy hash when the user doesn't exist, so response time
    // doesn't reveal which emails have accounts.
    const hash = user && !user.deletedAt ? user.passwordHash : '$2b$10$WS672EF6kk2.z3Z18ozus.c.WACNzQsiOHqqN7zR/4BZwC3Ay3uFK';
    const isValid = await bcrypt.compare(password, hash);

    if (!user || user.deletedAt || !isValid) {
        const error = new Error('Invalid email or password');
        error.statusCode = 401;
        throw error;
    }

    const token = jwt.sign(
        { id: user.id, userId: user.id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
    );

    return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
}

module.exports = { registerUser, loginUser };
