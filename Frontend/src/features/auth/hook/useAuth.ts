import { useDispatch, useSelector } from "react-redux";
import { useCallback } from "react";
import { setUser, setError, setLoading } from "../states/auth.slice.ts";
import {
    getCurrentUser,
    login as loginApi,
    register as registerApi,
    logout as logoutApi
} from "../service/auth.api.ts";
import { getAuthErrorMessage } from "../utils/getAuthErrorMessage.ts";
import toast from "react-hot-toast";
import axios from "axios";
import type { RootState, AppDispatch } from "../../../app/app.store.ts";
import type { User, AuthResponse } from "../../../types";

export const useAuth = () => {
    const dispatch: AppDispatch = useDispatch();
    const { user, isLoading, error } = useSelector((state: RootState) => state.auth);

    const handleAuthSuccess = (data: AuthResponse) => {
        if (data.user) {
            dispatch(setUser(data.user));
        }
        if (data.message) {
            toast.success(data.message);
        } else {
            toast.success("Authentication successful!");
        }
    };

    const handleAuthError = (err: unknown) => {
        const errorMsg = getAuthErrorMessage(err);
        dispatch(setError(errorMsg));
        toast.error(errorMsg);
    };

    const handleSignup = async (name: string, email: string, password: string): Promise<User | undefined> => {
        dispatch(setLoading(true));
        dispatch(setError(null));

        try {
            const res = await registerApi(name, email, password);
            if (res?.success) {
                handleAuthSuccess(res);
                return res.user;
            }
        } catch (error) {
            handleAuthError(error);
            throw error;
        } finally {
            dispatch(setLoading(false));
        }
    };

    const handleLogin = async (email: string, password: string): Promise<User | undefined> => {
        dispatch(setLoading(true));
        dispatch(setError(null));

        try {
            const res = await loginApi(email, password);
            if (res?.success) {
                handleAuthSuccess(res);
                return res.user;
            }
        } catch (error) {
            handleAuthError(error);
            throw error;
        } finally {
            dispatch(setLoading(false));
        }
    };

    const handleGetCurrentUser = useCallback(async (): Promise<User | undefined> => {
        dispatch(setLoading(true));
        dispatch(setError(null));

        try {
            const res = await getCurrentUser();
            if (res?.success && res.user) {
                dispatch(setUser(res.user));
                return res.user;
            }
        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === 401) {
                // Expected when user not logged in, no toast
                dispatch(setUser(null));
                return;
            }
            handleAuthError(error);
        } finally {
            dispatch(setLoading(false));
        }
    }, [dispatch]);

    const handleLogout = async (): Promise<void> => {
        dispatch(setLoading(true));
        try {
            await logoutApi();
            dispatch(setUser(null));
            toast.success("Logged out successfully");
        } catch (error) {
            handleAuthError(error);
        } finally {
            dispatch(setLoading(false));
        }
    };

    return {
        user,
        loading: isLoading,
        error,
        handleLogin,
        handleSignup,
        handleGetCurrentUser,
        handleLogout
    };
};

export default useAuth;
