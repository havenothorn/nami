---
id: browser-excel-blob-cors
language: en
title: "Downloading Excel Files in the Browser: Blob and a CORS Fix"
excerpt: "How to download the binary Blob an API returns as an Excel file in the browser: Blob and URL.createObjectURL, responseType, and why the Content-Disposition header was hidden by CORS (and how exposedHeaders fixes it)."
category: Engineering
tags:
  - Blob
  - CORS
  - Axios
  - Excel
  - Browser
date: "2024-04-22"
readTime: "7 min read"
imageUrl: ""
ogImage: "/images/posts/browser-excel-blob-cors/01-blob-structure.png"
author:
  name: "Nami"
  avatarUrl: ""
  role: "Author"
engagementScore: "0%"
recommendedPostIds:
  - nestjs-proxy-request-aborted
---

> **Note:** This post was originally published in Korean on 2024-04-22 and has been rewritten to support both English and Korean. Original post (Korean only): [https://nami-socket.tistory.com/47](https://nami-socket.tistory.com/47)

> I'll send you the Excel data as binary.

Excel data as binary..? My mentor said he would send the data converted into an Excel file as binary. I learned a lot while implementing it, and since I wanted to share that, I used this chance to study it more deeply and write it up.

For example, suppose a user who manages data from a simple survey needs an Excel file in order to export it. The user should be able to choose which results to export, send the request to the server with that data, and download an Excel file in the response. Receiving the response as binary data is what this means. Let's go through how to do it, slowly.

## Blob : Binary Large Object

A collection of binary data stored as a single Entity. It generally means binary multimedia files such as images and audio stored in object form. It is often a large chunk of data reaching gigabytes.

The first Blob was a large, amorphous chunk of data invented by Jim Starkey. The data type and definition were introduced to describe data that was not originally defined in traditional computer database systems. Because the size to be stored was so large at the time, it was first defined as a field in database systems in the 1970s and 1980s. As technology advanced and disk space became cheaper, it came to be used.

- Video, audio, image, graphics, XML files, etc.

With a Blob, distributed data can be treated and processed as if it were one continuous block.

![A Blob is made of type (image/png) and blobParts (blob1, blob2, ..., str, buffer)](/images/posts/browser-excel-blob-cors/01-blob-structure.png)

#### Structure of a Blob

⚫️ blobParts : an array of Blob, BufferSource, and String values

⚫️ options

⚪️ type : Blob type, MIME-type

⚪️ ending : determines whether line endings are converted to the current OS's newline (`\r\n` or `\n`),
"transparent" is the default and "native" can be set for conversion

```javascript
new Blob(blobParts, options);

// example
const blob = new Blob([JSON.stringify(obj, null, 2)], {
  type: "application/json",
});
```

Because a Blob object stores binary data directly in memory instead of at a filesystem path, web browsers can also process data quickly without communicating with a server. I'll explain this part in more detail below!

Now that we know what type a Blob is, let's actually receive the Blob the backend sends! How can we receive it?

First, there is a very important part to the request.

## Set the MIME Type to "blob" with responseType

If you use axios, you need to set it in the config part of the POST request.

```javascript
post<T = any, R = AxiosResponse<T>, D = any>(url: string, data?: D, config?: AxiosRequestConfig<D>): Promise<R>;

// ResponseType
export type ResponseType =
    | 'arraybuffer'
    | 'blob'
    | 'document'
    | 'json'
    | 'text' // Default if not specified
    | 'stream';
```

If we receive a Blob as the response, how do we then download it?

**You can create a downloadable Blob url and attach it to the DOM!**

#### ✔️ URL.createObjectURL

With the URL.createObjectURL method, you can create a unique URL from a Blob object. The URL generated this way takes the form `blob:` and can be used in any HTML tag with a src attribute and in CSS properties.

```javascript
const blobUrl = window.URL.createObjectURL(newBlob);
console.log(blobUrl); // blob:xxxxxx-xxxxxxx-xxxx-xxx
```

The generated URL is stored in the browser memory of the current tab, and it points to the mapped Blob object. Because of this, even a short string gives access to the original Blob object and lets you retrieve the file. The generated URL is only valid in the current document. If you refresh the current document or try to use the URL on another page, it won't work.

#### ✔️ URL.revokeObjectURL

Once a Blob object is converted to a URL and kept mapped in memory, the browser considers that URL valid until it is explicitly released. So garbage collection does not happen. Therefore, once you decide a blob URL is no longer needed, it's best to release it explicitly.

If you use a blob for a download, the dynamically created Blob is only needed for the moment of download and not after that, so releasing it immediately prevents memory leaks.

```javascript
import axios from 'axios';

const sendPostRequest = (url, data) => {
  axios({
    method: 'post',
    url: url,
    data: data,
    responseType: 'blob'  // must be set to blob
  })
  .then((res) => {
    const url = window.URL.createObjectURL(new Blob([res.data])); // ✔️
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url); // ✔️
  })
  .catch((error) => {
    console.error('Request failed:', error);
  });
};
```

The code above is the most basic way to receive Blob data.

#### I want the file name the backend specifies..!

Up to here it was easy. The download worked too! But I wanted to get the filename the backend specified as well. It was puzzling that Talend API TESTER received it as `EXPORT.xlsx`, so I gave it a try.

![Response Headers with the Content-Disposition header highlighted](/images/posts/browser-excel-blob-cors/02-response-headers-content-disposition.png)

Response Headers

The filename from the backend could be found in the content-disposition part of the header. It was clearly shown in the Network tab. (The screenshot is of a response header from some arbitrary file.)

When receiving the response, I tried extracting the `filename=` part specified in the header's content-disposition to download with it.

```javascript
import axios from 'axios';

const sendPostRequest = (url, data) => {
  axios({
    method: 'post',
    url: url,
    data: data,
    responseType: 'blob'
  })
  .then((res) => {
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    // get filename
    const fileName = res.headers["content-disposition"].match(/filename="?(.+)"?/)[1];
    link.href = url;
    link.setAttribute('download', fileName );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  })
  .catch((error) => {
    console.error('Request failed:', error);
  });
};
```

But it kept printing undefined. Why!

Checking, it was a CORS problem. It wasn't in the res.header that is generally allowed access.

Response headers on the CORS allowed list

⚫️ Cache-Control

⚫️ Content-Language

⚫️ Content-Length

⚫️ Content-Type

⚫️ Expires

⚫️ Last-Modified

⚫️ Pragma

You can allow the response headers you want individually, or use a wildcard.

```javascript
Access-Control-Expose-Headers: [<header-name>[, <header-name>]*]
Access-Control-Expose-Headers: *
```

Since I was using axios, I used the cors middleware and added the Content-Disposition header individually to the exposedHeaders option.

```javascript
app.use(cors({
  exposedHeaders: ['Content-Disposition']
}))
```

With that applied, I confirmed the download used the file name the backend specified.

Also, when a PostRequest is used commonly, responseType will often be the default text and get omitted. Since declaring it additionally is a hassle, it's better to type it as props: responseType?: string and declare it when there's something special like blob.

As an example, let's take sending survey results to the server and downloading them as Excel.

```javascript
import axios, { AxiosResponse } from 'axios';

interface SurveyResponse {
  userId: number;
  response: string;
}

const postRequest = async (
  url: string,
  data: any,
  responseType?: 'arraybuffer' | 'blob' | 'document' | 'json' | 'text' | 'stream' = 'text'
): Promise<AxiosResponse<any>> => {
  try {
    const response = await axios.post(url, data, { responseType });
    return response;
  } catch (error) {
    console.error('Error in postRequest:', error);
    throw error;
  }
};

const handleSendSurveyResults = async (surveyResponses: SurveyResponse[]): Promise<void> => {
  try {
    const res = await postRequest("/api/survey/results", { surveyData: surveyResponses }, 'blob');
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement("a");
    const fileName = res.headers["content-disposition"].match(/filename="?(.+)"?/)[1];
    link.href = url;
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Failed to send survey results:', error);
  }
};
```

It would probably be nice to manage postRequest separately as a hook, but~ I'll skip it.. I think you can refer to it and apply it.

Lately I've been thinking about how to keep and share what I learn as I encounter real work at the company. The process of solving problems in an environment where I can grow step by step has been enjoyable. I'll keep running into things, gaining experience, and growing this way.

---

### References

- [Understanding Blob](https://heropy.blog/2019/02/28/blob/)
- [Understanding Blob and fetching an Excel file](https://minhanpark.github.io/today-i-learned/get-blob-with-axios/)
- [What is Blob storage?](https://www.cloudflare.com/ko-kr/learning/cloud/what-is-blob-storage/)
- [What is a BLOB (Binary Large Object)? Can it be Tokenized?](https://cloudsecurityalliance.org/blog/2022/05/04/what-is-a-blob-binary-large-object-can-it-be-tokenized)
- [Blob (ko.javascript.info)](https://ko.javascript.info/blob)
- [Base64 / Blob / ArrayBuffer / File handling summary](https://inpa.tistory.com/entry/JS-%F0%9F%93%9A-Base64-Blob-ArrayBuffer-File-%EB%8B%A4%EB%A3%A8%EA%B8%B0-%EC%A0%95%EB%A7%90-%EC%9D%B4%ED%95%B4%ED%95%98%EA%B8%B0-%EC%89%BD%EA%B2%8C-%EC%84%A4%EB%AA%85#blob_%EC%9D%B4%EB%AF%B8%EC%A7%80_%EB%8B%A4%EB%A3%A8%EA%B8%B0)
- [Binary Large Object (Wikipedia)](https://ko.wikipedia.org/wiki/%EB%B0%94%EC%9D%B4%EB%84%88%EB%A6%AC_%EB%9D%BC%EC%A7%80_%EC%98%A4%EB%B8%8C%EC%A0%9D%ED%8A%B8)
- [What is Blob?](https://kimchunsick.me/2021-04-12-what-is-blob/)
- [CORS-safelisted response header (MDN)](https://developer.mozilla.org/en-US/docs/Glossary/CORS-safelisted_response_header)
- [Access-Control-Expose-Headers (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Access-Control-Expose-Headers)
- [When an Axios response header has no value](https://bogmong.tistory.com/5)
