const LOGIN_RESPONSE_KEY = "loginResponse";

export const storeLoginResponse = (loginResponse) => {
    if (
        !loginResponse?.accessToken ||
        !loginResponse?.refreshToken ||
        !loginResponse?.userResponseDto
    ) {
        throw new Error("The login response is incomplete.");
    }

    localStorage.setItem(LOGIN_RESPONSE_KEY, JSON.stringify(loginResponse));
};

export const clearLoginResponse = () => {
    localStorage.removeItem(LOGIN_RESPONSE_KEY);
};

export const getLoginResponse = () => {
    const storedResponse = localStorage.getItem(LOGIN_RESPONSE_KEY);
    if (!storedResponse) {
        return null;
    }

    try {
        const loginResponse = JSON.parse(storedResponse);
        if (
            !loginResponse?.accessToken ||
            !loginResponse?.refreshToken ||
            !loginResponse?.userResponseDto
        ) {
            localStorage.removeItem(LOGIN_RESPONSE_KEY);
            return null;
        }

        return loginResponse;
    } catch {
        localStorage.removeItem(LOGIN_RESPONSE_KEY);
        return null;
    }
};
