# 끝없는 성

위아래도 끝도 없는 목조 성 안으로 떨어지는 12초 원테이크. Three.js로 만들었고, 건물·재질·빛·소리는 모두 코드로 생성합니다.

- 다시 재생: 클릭 또는 스페이스바
- 소리: 브라우저가 첫 재생의 소리를 막으면, 클릭할 때 소리와 함께 처음부터 재생됩니다. `M`으로 끄고 켭니다.
- 해상도 고정: 주소 끝에 `?pr=1`

## 빌드

    npm ci
    npm run build    # dist/index.html

`main`에 푸시하면 GitHub Actions가 GitHub Pages로 배포합니다. 저장소 Settings → Pages → Source를 **GitHub Actions**로 한 번 설정해야 합니다.
