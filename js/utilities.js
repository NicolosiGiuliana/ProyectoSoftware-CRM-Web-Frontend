const BASE_URL = "http://localhost:7253/api/v1";

export const CAMPAIGN_URLS = {
    GET_CAMPAIGN: `${BASE_URL}/CampaignType`,
}

export const CLIENT_URLS = {
    GET_CLIENT: `${BASE_URL}/Client`,
    POST_CLIENT: `${BASE_URL}/Client`,
}

export const INTERACTION_URLS = {
    GET_INTERACTION: `${BASE_URL}/InteractionTypes`,
}

export const PROJECT_URLS = {
    GET_FILTERS: `${BASE_URL}/Project`,
    POST: `${BASE_URL}/Project`,
    GET_PROJECT_BY_ID: (id) => `${BASE_URL}/Project/${id}`,
    PATCH_INTERACTION: (id) => `${BASE_URL}/Project/${id}/interactions`,
    PATCH_TASK: (id) => `${BASE_URL}/Project/${id}/tasks`,
    PUT_TASK: (id) => `${BASE_URL}/Tasks/${id}`
}

export const TASKSTATUS_URLS = {
    GET_STATUS: `${BASE_URL}/TaskStatus`,
}

export const USER_URLS = {
    GET_USER: `${BASE_URL}/User`,
}