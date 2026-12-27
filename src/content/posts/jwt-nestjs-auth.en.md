---
id: jwt-nestjs-auth
language: en
title: "What Is JWT? Token-Based Authentication and Authorization Explained with NestJS"
excerpt: "What a JWT (JSON Web Token) is made of, how token-based auth differs from sessions, and how authentication and authorization work in NestJS with JwtGuard and JwtStrategy."
category: Engineering
tags:
  - JWT
  - NestJS
  - Authentication
  - Authorization
  - Passport
date: "2025-01-30"
readTime: "8 min read"
imageUrl: ""
ogImage: "/images/posts/jwt-nestjs-auth/01-jwt-encoded-decoded.png"
author:
  name: "Nami"
  avatarUrl: ""
  role: "Author"
engagementScore: "0%"
recommendedPostIds:
  - nestjs-proxy-request-aborted
---

> **Note:** This post was originally published in Korean on 2025-01-30 and has been rewritten to support both English and Korean. Original post (Korean only): [https://nami-socket.tistory.com/59](https://nami-socket.tistory.com/59)

I looked back at an old Velog post I wrote about JWT on June 27, 2023. I remembered writing it back then with no work experience and not really understanding the theory, hoping that if I wrote it down somehow, it would eventually start to feel familiar. Writing about JWT again, I thought I could compare how much has changed. I'll try to write it simply enough that anyone — whether they've encountered JWT or not — can understand.

---

## JWT JSON Web Token

A token-based authentication method in JSON format, used on the web. It is an open standard (RFC 7519) for securely sharing JSON data between client and server. It has the advantage of being compact and safe to use in URLs.

### Session-Based Authentication VS Token-Based Authentication

**Session-based authentication** stores the user's session information on the server side and gives the client a unique session ID that identifies that session. Because the client's state information must be stored and maintained whenever a request arrives, it is Stateful, and because the server manages the authentication information, it is much more stable security-wise.

✔️ Session management is easy, so logging out can be done simply by removing the session.

KakaoTalk device management — user-driven

✔️ Centralized session management makes activity tracking and control convenient.

OTT concurrent-stream management — service-provider-driven

✔️ As users increase, it can cause overload, so it is not easy to scale.

✔️ A server is always required to manage session state.

**Token-based authentication** sends a token along in the HTTP header when making a request to the server, and checks whether the user is authenticated (validated). Unlike server-based authentication, it doesn't store the user's authentication information on the server and handles authorization solely from the client's request, giving it a Stateless structure.

✔️ No extra storage is needed.

✔️ Excellent scalability.

✔️ Used for SSO (Single-Sign-On).

✔️ It is hard to forcibly invalidate a token that has already been issued before it expires.

✔️ Information inside a token cannot be updated until it expires.

✔️ Its size can grow with the amount of information it carries, which can increase network load.

**What is SSO (Single-Sign-On)?**

A technology that lets you use multiple services without additional authentication after a single (Single) login authentication (Sign-On). Authentication is performed in one system (the authentication server), and that authentication server tells each service server the authentication information.

> **Is JWT vulnerable to security issues? 🧐**
> Storing the token in an HTTP header makes it vulnerable to XSS attacks. That creates a risk of token theft, which I'll explain more below; you defend against it by setting a short-lived Access Token and storing the Refresh Token in an HttpOnly cookie.
> And the difficulty of invalidating an already-issued token can also be defended against by storing the Refresh Token in a DB and deleting the Refresh Token on logout.

### Structure of a JWT

It consists of three sections: Header, Payload, and Signature. Each section is a URL_safe Base64-encoded string so it can be used as a URL parameter, separated by periods '.'.

![An encoded JWT and its decoded Header, Payload, and Signature as shown on jwt.io](/images/posts/jwt-nestjs-auth/01-jwt-encoded-decoded.png)

*jwt.io*

#### Header

It consists of the token type (typ) and the algorithm used to generate the signature (alg).

#### Payload

It holds the data you want to transmit. One piece of information is called a Claim, and it is made up of a name/value pair.

There are 3 kinds of claims.

1️⃣ **Registered Claim**

Standard claims predefined in the JWT specification. They are optional.

- **iss** (Issuer): the token issuer
- **sub** (Subject): the subject of the token (information like the user identifier)
- **aud** (Audience): the audience of the token (which system or user it is valid for)
- **exp** (Expiration Time): the token expiration time
- **iat** (Issued At): the token issue time
- **nbf** (Not Before): indicates the token is not valid before a certain time

```javascript
{
  "iss": "example.com",         // Issuer
  "sub": "1234567890",         // User ID (Subject)
  "aud": "myapp",              // Audience
  "exp": 1717041600,           // Expiration time (Unix timestamp)
  "iat": 1717038000,           // Issued at (Unix timestamp)
  "nbf": 1717037000            // Not before (Unix timestamp)
}
```

> **What happens when exp expires?** 🧐
> When a user logs in, the server initially issues two tokens: an Access Token and a Refresh Token. Normally the client includes the Access Token in the header when making requests. But if the exp time has passed, it uses the Refresh Token issued at the start to request a new Access Token, and the server issues a fresh Access Token.
>
> That's why the Refresh Token is usually stored in an HttpOnly cookie rather than Local Storage, for security.

2️⃣ **Public Claim**

User-defined claims that must have collision-resistant names, so they are named in URI format.

```javascript
{
  "iss": "example.com",
  "sub": "1234567890",
  "https://yourapp.com/permissions": [     // Claim defined as a URI (recommended)
    "read",
    "write",
    "delete"
  ],
  "https://yourapp.com/features": [        // Feature information of the application
    "featureA",
    "featureB"
  ]
}
```

**3️⃣ Private Claim**

User-defined claims that store information arbitrarily agreed upon between the client and server.

```javascript
{
  "iss": "example.com",
  "sub": "1234567890",
  "userId": "U-987654321",      // Private claim - user ID
  "organizationId": "O-12345",  // Private claim - organization ID
  "isBetaUser": true            // Private claim - whether the user is a beta user
}
```

#### Signature

It holds the Base62-encoded Header and Payload encrypted with the algorithm configured with the Secret key that only the server has.

> HS256(base64UrlEncode(header) + "." + base64UrlEncode(payload), Secret key)

### Authentication & Authorization with JWT

#### A closer look at verifying JWTs in NestJS

**Authentication** — the process of verifying a user's identity

The simplest example is logging in with an ID and PW.

![Authentication flow from the client's login request to JWT creation and the DB check](/images/posts/jwt-nestjs-auth/02-authentication-login-flow.png)

I built the login process by hand.

With JWT, when the client sends its first login request to the server, the server responds with an Access Token and a Refresh Token.

Then the client stores the Token the server responded with.

**Authorization**

The process after authentication

The procedure that checks which resources an authenticated user may access.

![Authorization flow: JwtGuard and JwtStrategy verify the client's GET request and respond via req.user](/images/posts/jwt-nestjs-auth/03-authorization-request-flow.png)

I built the data query process by hand.

With JWT, the client makes requests with the Access Token to the server when needed. The server verifies the token and handles user authorization.

When implementing JWT-based authentication in NestJS you use JwtGuard and JwtStrategy. These two perform the JWT verification process automatically, which makes them very convenient to apply. Let's look more closely at what each does.

**JwtGuard** checks the user's role or permissions and controls access. JwtStrategy runs through JwtGuard, so JwtGuard can be seen as the higher-level concept. In a protected API, the authorization logic uses the req.user information verified by JwtStrategy.

To apply JWT protection to only specific APIs, use @UseGuards(JwtAuthGuard) on the controller.

```typescript
// cats.controller.ts

@Controller('cats')
@UseInterceptors(SuccessInterceptor)
@UseFilters(HttpExceptionFilter)
export class CatsController {
  constructor(
    private readonly catsService: CatsService,
    private readonly authService: AuthService,
  ) {}

  @ApiOperation({ summary: 'Get the current cat' })
  @UseGuards(JwtAuthGuard) // use JwtGuard
  @Get()
  getCurrentCat(@CurrentUser() cat) {
    return cat.readOnlyData;
  }
}
```

```typescript
// jwt.guard.ts

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
```

**JwtStrategy** uses the passport-jwt library to parse and verify the JWT.

Extract Token from Header ➡️ Verify Signature with the Secret key ➡️ Check whether the Token is expired ➡️ Extract user info from Payload and store it in req.user

```typescript
// jwt.strategy.ts

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly catsRepository: CatsRepository) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), // extract JWT from Authorization header
      secretOrKey: process.env.JWT_SECRET, // Secret Key for verifying the JWT signature
      ignoreExpiration: false, // reject expired tokens
    });
  }

  async validate(payload: Payload) { // validate JWT Payload - check user info
    const cat = await this.catsRepository.findCatByIdWithoutPassword(
      payload.sub,
    );

    if (cat) {
      return cat; // store the verified user info in req.user
    } else {
      throw new UnauthorizedException('You do not have access.');
    }
  }
}
```

After this process, JwtGuard gives final approval and the controller returns the API response.

---

Actually implementing it in code, the libraries Nest provides made it easy to apply. I put a lot of effort into the diagrams in particular, because I wanted to show the process in a way that's easy to understand. In the past I was disappointed I couldn't explain the internal implementation and details of how JWT works; I'm glad to show it in more detail this time. I had only understood authentication and authorization as concepts, and this time I think I could show how they can actually be applied in practice.

### References

- [Inflearn course (amamov/teaching-nestjs-a-to-z)](https://github.com/amamov/teaching-nestjs-a-to-z)
- [What is JWT?](https://tech.toktokhan.dev/2021/04/30/JWT/)
- [Session vs. JWT: Top 5 system design questions even seniors get wrong](https://maily.so/devpill/posts/vpzl3mnmzk9)
- [Why most OAuth 2.0 services use JWT](https://blog.logto.io/ko/why-jwt-in-most-oauth-2-services)
- [What is JWT?](https://blog.postman.com/what-is-jwt/)
- [JSON Web Tokens (Auth0 docs)](https://auth0.com/docs/secure/tokens/json-web-tokens)
- [What is JWT (JSON Web Token)? (server-based / token-based authentication)](https://dev-coco.tistory.com/103)
- [JSON Web Token (JWT): building a token-based authentication system](https://www.jaenung.net/tree/4150?srsltid=AfmBOooM9ardVgUtoTOgjsgml5qBN9iRbvapP4y5Wg7ljegKC0NrxjKQ)
- [Cookies vs. sessions vs. tokens (JWT): which should you use?](https://ksh-coding.tistory.com/113)
- [Where and how should authentication/authorization be implemented?](https://dev.gmarket.com/45)
- [jwt.io](https://jwt.io/)
- [Nest: Passport](https://docs.nestjs.com/recipes/passport)
- [[Nest.js] Implementing authentication and authorization with Guards and JWT](https://medium.com/@wellsy001012/nest-js-guard%EC%99%80-jwt%EB%A5%BC-%EC%9D%B4%EC%9A%A9%ED%95%9C-%EC%9D%B8%EC%A6%9D-%EC%9D%B8%EA%B0%80-%EA%B5%AC%ED%98%84%ED%95%98%EA%B8%B0-57d7855a267e)
- [JSON WEB TOKEN: concept / components / how it works / pros and cons / differences from Session / storage location](https://ivory-room.tistory.com/88)
- [Handling login safely on the frontend](https://velog.io/@yaytomato/프론트에서-안전하게-로그인-처리하기#-브라우저-저장소-종류와-보안-이슈)
- [How Access Token & Refresh Token work](https://inpa.tistory.com/entry/WEB-%F0%9F%93%9A-Access-Token-Refresh-Token-%EC%9B%90%EB%A6%AC-feat-JWT)
- [Implementing SSO with authentication tokens](https://brunch.co.kr/@sangjinkang/36)
- ChatGPT
