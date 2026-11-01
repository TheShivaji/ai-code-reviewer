import jwt from "jsonwebtoken"
import { AuthRequest } from "../controllers/auth.controller.js"
import type {  Response, NextFunction } from "express"

interface DecodedToken {
    id: number
    email: string
    exp: number
}   

export const authUser = async(req:AuthRequest , res:Response , next:NextFunction) => { 
    const token = req.cookies.token || req.headers["authorization"]?.split(" ")[1]

    if(!token){
        return res.status(401).json({
            success: false,
            message: "Unauthorized"
        })
    }

    try{
        const decoded = jwt.verify(token , process.env.JWT_SECRET!) as DecodedToken
        req.userId = decoded.id
        next()
    }catch(error){
        res.status(401).json({
            success: false,
            message: "Invalid token"
        })
    }
}