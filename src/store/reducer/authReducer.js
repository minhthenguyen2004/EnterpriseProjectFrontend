const initialState = {
    jwtToken: "",
    username: "",
    cardId: "",
    roles: [],
    permissions: []
}

export const authReducer = (state = initialState, action) => {
    switch (action.type) {
        case "LOGIN": {
            return {
                ...state,
                jwtToken: action.payload?.jwtToken,
                username: action.payload?.username,
                cardId: action.payload?.cardId,
                roles: action.payload?.roles,
                permissions: action.payload?.permissions || []
            }
        }

        case "LOGOUT": {
            return {
                ...state,
                jwtToken: "",
                username: "",
                cardId: "",
                roles: [],
                permissions: []
            }
        }
        default:
            return state;
    }
}