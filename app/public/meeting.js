export function meetingDialog(agents, onChoose) {
  const dialog = document.getElementById("meeting-dialog");
  const options = dialog.querySelector("fieldset"),
    form = dialog.querySelector("form");
  options.replaceChildren();
  const selected = new Map();
  for (const agent of agents) {
    const label = document.createElement("label"),
      check = document.createElement("input");
    check.type = "checkbox";
    check.value = agent.id;
    check.checked = agent.id === "main";
    if (check.checked) selected.set(agent.id, agent);
    label.append(check, agent.name);
    if (agent.model) {
      const model = document.createElement("small");
      model.textContent = agent.model;
      label.append(model);
    }
    check.onchange = () => {
      if (check.checked) selected.set(agent.id, agent);
      else selected.delete(agent.id);
      refresh();
    };
    options.append(label);
  }
  const title = dialog.querySelector("input[name=title]"),
    submit = dialog.querySelector("button[type=submit]");
  title.value = "";
  const refresh = () => {
    submit.disabled = selected.size < 2 || selected.size > 6;
    title.placeholder =
      selected.size > 1
        ? [...selected.values()]
            .map((a) => a.name)
            .join(", ")
            .slice(0, 80)
        : "Name this meeting";
  };
  refresh();
  dialog.querySelector("button[type=button]").onclick = () => dialog.close();
  form.onsubmit = (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    dialog.close();
    onChoose({
      kind: "meeting",
      name: title.value.trim() || title.placeholder,
      members: [...selected.values()],
    });
  };
  dialog.showModal();
}
export function filePreviews(container, files = []) {
  for (const f of files) {
    const preview = document.createElement("details"),
      summary = document.createElement("summary");
    preview.className = "chat-file-preview";
    summary.textContent = f.name;
    preview.append(summary);
    if (f.jpeg) {
      preview.open = true;
      const image = document.createElement("img");
      image.src = "data:image/jpeg;base64," + f.jpeg;
      image.loading = "lazy";
      image.alt = f.name;
      preview.append(image);
    } else if (f.text) {
      const text = document.createElement("pre");
      text.textContent = f.text;
      preview.append(text);
    }
    container.append(preview);
  }
}

// Boundaries come from the saved round. A model cannot impersonate another
// participant by printing a heading in its reply.
const mounted = new Map();
export function renderRound(box, room, record) {
  if (!room || !record.result || !record.replySizes?.length) return false;
  let start = 0;
  for (const [i, length] of record.replySizes.entries()) {
    const member = room.members[i],
      header = document.createElement("div"),
      reply = document.createElement("pre");
    header.className = "meeting-speaker";
    reply.className = window.satMessageClass(false);
    reply.textContent = record.result.slice(
      start + member.name.length + 1,
      start + length,
    );
    start += length + 2;
    box.append(header, reply);
    mounted.set(header, window.satSpeaker(header, member.agent, member.name));
  }
  return true;
}
export function clearSpeakers() {
  for (const unmount of mounted.values()) unmount();
  mounted.clear();
}
