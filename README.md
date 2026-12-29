# VisionBoard

사진을 최대 33장까지 자유롭게 놓아 아이폰 13 미니 배경화면(1125×2436)을 만드는 웹앱입니다.
사진은 서버로 전송되지 않고 쓰는 사람의 브라우저에만 저장됩니다.

```
npm install
npm run dev      # 개발 서버
npm test         # 테스트
npm run build    # dist/ 에 정적 파일 생성
```

설계 결정은 [docs/adr](docs/adr) 에 있습니다. 웹사이트는 `gh-pages` 브랜치의 빌드 결과로 제공합니다.
