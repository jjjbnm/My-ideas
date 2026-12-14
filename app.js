const API = "https://api.github.com/repos/jjjbnm/My-ideas/issues?state=all&per_page=100";
const NEW_IDEA = "https://github.com/jjjbnm/My-ideas/issues/new?title=%5BIdea%5D%20&body=##%20%D7%94%D7%A8%D7%A2%D7%99%D7%95%D7%9F%0A%0A##%20%D7%90%D7%99%D7%9A%20%D7%96%D7%94%20%D7%99%D7%A2%D7%96%D7%95%D7%A8%3F%0A";
const state = { ideas: [], filter: "all", search: "", sort: "newest" };
const $ = (id) => document.getElementById(id);
const statusFor = (issue) => {
  const labels = issue.labels.map(x => (typeof x === "string" ? x : x.name).toLowerCase());
  if (issue.state === "closed" || labels.some(x => ["done","completed","הושלם","בוצע"].includes(x))) return {key:"done", label:"הושלם"};
  if (labels.some(x => ["in progress","בביצוע","בתהליך"].includes(x))) return {key:"progress", label:"בתהליך"};
  if (labels.some(x => ["planned","מתוכנן","accepted"].includes(x))) return {key:"planned", label:"מתוכנן"};
  return {key:"new", label:"חדש"};
};
const cleanBody = (body = "") => body.replace(/#{1,6}\s/g,"").replace(/\r/g," ").replace(/\n+/g," ").replace(/\s+/g," ").trim();
const formatDate = (date) => new Intl.DateTimeFormat("he-IL",{day:"numeric",month:"short",year:"numeric"}).format(new Date(date));
function render() {
  const query = state.search.trim().toLowerCase();
  let items = state.ideas.filter(x => {
    const status = statusFor(x).key;
    const matchesFilter = state.filter === "all" || status === state.filter;
    const matchesSearch = !query || (x.title + " " + x.body).toLowerCase().includes(query);
    return matchesFilter && matchesSearch;
  });
  items.sort((a,b) => state.sort === "votes" ? b.reactions.total_count-a.reactions.total_count : state.sort === "oldest" ? new Date(a.created_at)-new Date(b.created_at) : new Date(b.created_at)-new Date(a.created_at));
  $("ideas").innerHTML = "";
  $("empty").hidden = items.length !== 0;
  if (!items.length) return;
  for (const idea of items) {
    const status = statusFor(idea);
    const card = document.createElement("article");
    card.className = "idea-card";
    const top = document.createElement("div"); top.className = "card-top";
    const badge = document.createElement("span"); badge.className = "status " + status.key; badge.textContent = status.label;
    const number = document.createElement("span"); number.className = "issue-number"; number.textContent = "#" + idea.number;
    top.append(badge, number);
    const title = document.createElement("h3"); title.textContent = idea.title.replace(/^\[Idea\]\s*/i,"");
    const body = document.createElement("p"); body.textContent = cleanBody(idea.body) || "אין תיאור נוסף לרעיון הזה.";
    const bottom = document.createElement("div"); bottom.className = "card-bottom";
    const date = document.createElement("span"); date.className = "card-date"; date.textContent = formatDate(idea.created_at);
    const vote = document.createElement("a"); vote.className = "vote-link"; vote.href = idea.html_url; vote.target = "_blank"; vote.rel = "noreferrer"; vote.textContent = "▲ " + (idea.reactions.total_count || 0) + " הצבעות";
    bottom.append(date, vote); card.append(top,title,body,bottom); $("ideas").append(card);
  }
}
async function loadIdeas() {
  try {
    const response = await fetch(API, {headers:{"Accept":"application/vnd.github+json"}});
    if (!response.ok) throw new Error("GitHub API " + response.status);
    const issues = await response.json();
    state.ideas = issues.filter(x => !x.pull_request && (x.title.toLowerCase().includes("[idea]") || x.labels.some(l => (typeof l === "string" ? l : l.name).toLowerCase() === "idea")));
    $("totalCount").textContent = state.ideas.length;
    $("progressCount").textContent = state.ideas.filter(x => ["planned","progress"].includes(statusFor(x).key)).length;
    $("doneCount").textContent = state.ideas.filter(x => statusFor(x).key === "done").length;
    $("updated").textContent = "עודכן עכשיו";
    $("ideas").innerHTML = "";
    render();
  } catch (error) {
    $("ideas").innerHTML = "";
    $("error").hidden = false;
    $("updated").textContent = "לא זמין כרגע";
  }
}
$("search").addEventListener("input", e => {state.search=e.target.value;render()});
$("sort").addEventListener("change", e => {state.sort=e.target.value;render()});
document.querySelectorAll(".filter").forEach(button => button.addEventListener("click", () => {
  document.querySelector(".filter.active")?.classList.remove("active");
  button.classList.add("active"); state.filter=button.dataset.filter; render();
}));
document.querySelectorAll('a[href*="issues/new"]').forEach(a => {a.href=NEW_IDEA;a.target="_blank";a.rel="noreferrer"});
loadIdeas();