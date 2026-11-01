import jwt from "jsonwebtoken";
import prisma from "../db/prisma.js";
import bcrypt from "bcryptjs";
import type { Request, Response } from "express";

export interface AuthRequest extends Request {
    userId?: number | string;
}

export interface CookieOptions {
    httpOnly: boolean;
    maxAge: number;
    secure: boolean;
    sameSite: "lax" | "strict" | "none";
}

const getCookieOptions = (req: Request): CookieOptions => {
    const isProduction: boolean = !!(process.env.NODE_ENV === 'production' || (req.headers.origin && req.headers.origin.startsWith('https')));
    return {
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        secure: isProduction,
        sameSite: isProduction ? 'none' : 'lax'
    };
};

export const userRegister = async (req: Request, res: Response) => {
    try {
        const { name, email, password } = req.body;

        const existingUser = await prisma.user.findUnique({
            where: { email }
        });

        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: "User already exist"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword
            },
            select: {
                id: true,
                name: true,
                email: true
            }
        });

        const token = jwt.sign(
            { id: newUser.id },
            process.env.JWT_SECRET!,
            { expiresIn: '7d' }
        );
        res.cookie('token', token, getCookieOptions(req));

        res.status(201).json({
            success: true,
            message: "User are succesfully register",
            user: newUser
        });
    } catch (error) {
        console.log("Error in register", (error as Error).message);
        return res.status(500).json({ message: (error as Error).message });
    }
};

export const Login = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        const user = await prisma.user.findUnique({
            where: { email }
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        const match = await bcrypt.compare(password, user.password);

        if (!match) {
            return res.status(400).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET!,
            { expiresIn: '7d' }
        );
        res.cookie('token', token, getCookieOptions(req));

        res.status(201).json({
            success: true,
            user: { id: user.id, name: user.name, email: user.email }
        });

    } catch (error) {
        console.log("Error in login", (error as Error).message);
        return res.status(500).json({ message: (error as Error).message });
    }
};

export const logout = async (req: Request, res: Response) => {
    const options = getCookieOptions(req);
    res.clearCookie('token', {
        httpOnly: options.httpOnly,
        secure: options.secure,
        sameSite: options.sameSite,
        maxAge: 0
    });
    res.status(200).json({
        success: true,
        message: "User logged out successfully"
    });
};

export const getUser = async (req: AuthRequest, res: Response) => {
    try {
        const userId = Number(req.userId);
        if (isNaN(userId)) {
            return res.status(400).json({ message: 'Invalid user ID' });
        }

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                name: true,
                email: true
            }
        });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.status(200).json({
            success: true,
            user
        });
    } catch (error) {
        console.log("Error in getUser", (error as Error).message);
        return res.status(500).json({ message: (error as Error).message });
    }
};