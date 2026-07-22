export function getPreferMarkdown(): boolean {
    try {
        return window.localStorage.getItem("preferMarkdown") === "1" ? true : false;
    } catch (e) {
        console.error(e);
        return false;
    }
}

export function setPreferMarkdown(preferMarkdown: boolean) {
    try {
        window.localStorage.setItem("preferMarkdown", preferMarkdown ? "1" : "0");
    } catch (e) {
        console.error(e);
    }
}