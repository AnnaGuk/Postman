import { request } from "./methods.mjs";

const methodsWithoutBody = ["get", "delete"];

const createHtmlTag = config => {
  const tagName = config.tagName !== undefined ? config.tagName : "div";
  const tag = document.createElement(tagName);

  if (config.text !== undefined) {
    const text = document.createTextNode(config.text);
    tag.appendChild(text);
  }

  if (config.classNames !== undefined) {
    config.classNames.forEach(className => tag.classList.add(className));
  }

  if (config.event !== undefined) {
    tag.addEventListener(config.event.type, config.event.cb);
  }

  if (config.id !== undefined) {
    tag.id = config.id;
  }

  if (config.placeholder !== undefined) {
    tag.placeholder = config.placeholder;
  }

  const label = config.label || config.placeholder;
  if (label !== undefined) {
    tag.setAttribute("aria-label", label);
  }

  if (config.type !== undefined) {
    tag.type = config.type;
  }

  return tag;
};

const showStatus = (statusTag, text, isError) => {
  statusTag.textContent = text;
  statusTag.classList.toggle("status-error", isError);
};

const showResults = (result, statusTag, responseBoxTag) => {
  const status = `${result.status} ${result.statusText}`.trim();
  showStatus(statusTag, `${status} - ${result.time} ms`, !result.ok);

  // textContent, so that HTML in a response is never executed
  responseBoxTag.textContent =
    typeof result.data === "string"
      ? result.data
      : JSON.stringify(result.data, null, 2);
};

const handleMethodsChange = (bodyRows, methodSelectTag) => {
  if (methodsWithoutBody.includes(methodSelectTag.value)) {
    bodyRows.classList.add("hide");
  } else {
    bodyRows.classList.remove("hide");
  }
};

const handleButtonRow = event => {
  const row = event.target.parentElement;
  addRow(row);

  event.target.removeEventListener("click", handleButtonRow);
  event.target.addEventListener("click", () => {
    removeRow(row);
  });
  event.target.innerText = "Remove line";
};

const removeRow = row => {
  row.remove();
};
const addRow = row => {
  row.parentElement.appendChild(createBodyRowHtml());
};

const serializeData = bodyRows => {
  const data = {};

  [...bodyRows.children].forEach(row => {
    const [keyInput, valueInput] = row.querySelectorAll("input");
    if (keyInput.value.trim() !== "") {
      data[keyInput.value] = valueInput.value;
    }
  });

  return JSON.stringify(data);
};

const normalizeUrl = value => {
  const url = value.trim();
  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(url);

  // paths like /posts stay relative to the current page
  if (url === "" || hasScheme || url.startsWith("/")) {
    return url;
  }

  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])([:/?#]|$)/i.test(url);
  return `${isLocal ? "http" : "https"}://${url}`;
};

const sendRequest = async ({
  methodSelectTag,
  inputTag,
  buttonSendTag,
  statusTag,
  responseBoxTag,
  bodyRows
}) => {
  const url = normalizeUrl(inputTag.value);
  inputTag.value = url;

  if (url === "") {
    showStatus(statusTag, "Enter a URL first", true);
    responseBoxTag.textContent = "";
    inputTag.focus();
    return;
  }

  const method = methodSelectTag.value;
  const body = methodsWithoutBody.includes(method)
    ? undefined
    : serializeData(bodyRows);

  buttonSendTag.disabled = true;
  showStatus(statusTag, "Sending...", false);
  responseBoxTag.textContent = "";

  try {
    const result = await request({ method, url, body });
    showResults(result, statusTag, responseBoxTag);
  } catch (error) {
    showStatus(statusTag, "Request failed", true);
    responseBoxTag.textContent = `${error.message}\n\nCheck the URL and your connection. The API may also not allow requests from browsers (CORS).`;
  } finally {
    buttonSendTag.disabled = false;
  }
};

const createBodyRowHtml = () => {
  const rowTag = createHtmlTag({ classNames: ["post-container"] });
  const keyInputTag = createHtmlTag({
    tagName: "input",
    classNames: ["post"],
    placeholder: "Key"
  });
  const valueInputTag = createHtmlTag({
    tagName: "input",
    classNames: ["post"],
    placeholder: "Value"
  });

  const button = createHtmlTag({
    tagName: "button",
    classNames: ["btn-helper"],
    type: "button",
    text: "Add next row",
    event: {
      type: "click",
      cb: handleButtonRow
    }
  });

  rowTag.appendChild(keyInputTag);
  rowTag.appendChild(valueInputTag);
  rowTag.appendChild(button);

  return rowTag;
};

export const createPostmanAppGui = config => {
  const wrapperTag = createHtmlTag({ tagName: "main" });

  const bodyRows = createHtmlTag({ classNames: ["hide"] });
  const requestRowTag = createHtmlTag({ classNames: ["box-form"] });
  const methodSelectTag = createHtmlTag({
    tagName: "select",
    classNames: ["user-select"],
    label: "Request method",
    event: {
      type: "change",
      cb: () => {
        handleMethodsChange(bodyRows, methodSelectTag);
      }
    }
  });
  config.methods.forEach(method => {
    const methodTag = createHtmlTag({
      tagName: "option",
      classNames: ["user-option"],
      text: method,
      value: method
    });
    methodSelectTag.appendChild(methodTag);
  });
  requestRowTag.appendChild(methodSelectTag);

  const inputTag = createHtmlTag({
    tagName: "input",
    id: "source",
    placeholder: "https://api.example.com/posts",
    label: "Request URL"
  });
  requestRowTag.appendChild(inputTag);

  const statusTag = createHtmlTag({ classNames: ["status"] });
  statusTag.setAttribute("role", "status");

  const responseBoxTag = createHtmlTag({
    tagName: "pre",
    classNames: ["box-response"]
  });

  const buttonSendTag = createHtmlTag({
    tagName: "button",
    classNames: ["btn-send"],
    type: "submit",
    text: "Send Request"
  });
  requestRowTag.appendChild(buttonSendTag);

  const rowTag = createBodyRowHtml({});
  bodyRows.appendChild(rowTag);

  const formTag = createHtmlTag({
    tagName: "form",
    event: {
      type: "submit",
      cb: event => {
        event.preventDefault();
        sendRequest({
          methodSelectTag,
          inputTag,
          buttonSendTag,
          statusTag,
          responseBoxTag,
          bodyRows
        });
      }
    }
  });
  formTag.appendChild(requestRowTag);
  formTag.appendChild(bodyRows);
  wrapperTag.appendChild(formTag);

  wrapperTag.appendChild(statusTag);
  wrapperTag.appendChild(responseBoxTag);

  return wrapperTag;
};
