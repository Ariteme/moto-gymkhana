// Keep in sync with the "submit own results" policy in the database
export const isYoutubeUrl = url => /^https:\/\/(youtu\.be|((www|m)\.)?youtube\.com)\//.test(url)
