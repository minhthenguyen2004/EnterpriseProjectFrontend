import api from "../../api/api";
import { showCenterNotify } from "../../components/common/CenterNotification";

export const isLoading = (loading = true) => {
    return {
        type: "IS_LOADING",
        payload: loading
    }
}

export const isError = (error) => {
    return {
        type: "IS_ERROR",
        payload: error?.response?.data?.message || "Something went wrong"
    }
}

export const authenticateSignInUser = (sendData, toast, reset, navigate, setLoader) => async (dispatch) => {
    try {
        setLoader(true);

        const { data } = await api.post("/auth/login", sendData);

        dispatch({
            type: "LOGIN",
            payload: data
        })

        localStorage.setItem("auth", JSON.stringify(data));
        setLoader(false);
        reset();
        showCenterNotify({ type: "success", message: "Login successful" });
        navigate("/");

    } catch (error) {
        setLoader(false);
        showCenterNotify({ type: "fail", message: error?.response?.data?.message || "Internal Server Error" });
    } finally {
        setLoader(false);
    }
}

export const logoutUser = (toast, navigate) => async (dispatch) => {
    try {
        await api.post("/auth/logout");

        dispatch({
            type: "LOGOUT",
        });

        showCenterNotify({ type: "success", message: "Logout successful" });
        navigate('/login');

        localStorage.removeItem("auth");
    } catch (error) {
        console.log(error);
    }
}