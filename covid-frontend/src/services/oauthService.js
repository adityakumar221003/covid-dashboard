import api from "./api.js";

const OAUTH_PROVIDERS = new Set(["google", "github"]);

export const startOAuthLogin = (provider) => {
    if (!OAUTH_PROVIDERS.has(provider)) {
        return Promise.reject(new Error("Unsupported OAuth provider."));
    }

    const backendUrl = new URL(api.defaults.baseURL);
    const popup = window.open(
        new URL(`/oauth2/authorization/${provider}`, backendUrl).toString(),
        "oauth-login",
        "popup,width=500,height=650"
    );

    if (!popup) {
        return Promise.reject(new Error("Allow popups to continue signing in."));
    }

    return new Promise((resolve, reject) => {
        let closeTimeout;
        const timeout = window.setTimeout(() => {
            finish(() => reject(new Error("OAuth sign-in timed out. Please try again.")));
        }, 120000);

        const closedCheck = window.setInterval(() => {
            if (popup.closed) {
                window.clearInterval(closedCheck);
                closeTimeout = window.setTimeout(() => {
                    finish(() => reject(new Error("OAuth sign-in was cancelled.")));
                }, 1000);
            }
        }, 500);

        const finish = (complete) => {
            window.clearTimeout(timeout);
            window.clearTimeout(closeTimeout);
            window.clearInterval(closedCheck);
            window.removeEventListener("message", handleMessage);
            if (!popup.closed) {
                popup.close();
            }
            complete();
        };

        const handleMessage = (event) => {
            if (event.origin !== backendUrl.origin || event.source !== popup) {
                return;
            }

            if (event.data?.type === "oauth-login-success") {
                finish(() => resolve(event.data.loginResponse));
            } else if (event.data?.type === "oauth-login-error") {
                finish(() => reject(new Error(event.data.message || "OAuth sign-in failed.")));
            }
        };

        window.addEventListener("message", handleMessage);
    });
};
