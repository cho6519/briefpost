import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description: "BriefPost 블로그의 개인정보처리방침, 구글 애드센스 쿠키 사용 안내 및 이용자 권리 고지입니다.",
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-2xl py-6 sm:py-10 space-y-8">
      <header className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
          개인정보처리방침
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          시행일자: 2025년 1월 1일 | 최근 개정일자: 2026년 12월 6일
        </p>
      </header>

      <div className="space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300 break-keep">
        <p>
          BriefPost(이하 &apos;사이트&apos;)는 정보주체의 자유와 권리 보호를 위해 「개인정보 보호법」 및 관계 법령이 정한 바를 준수하며, 이용자의 개인정보를 보호하고 이와 관련한 고충을 신속하고 원활하게 처리할 수 있도록 다음과 같이 개인정보처리방침을 수립·공개합니다.
        </p>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 border-l-3 border-blue-600 pl-2.5">
            1. 수집하는 개인정보 항목 및 수집 방법
          </h2>
          <p>
            본 사이트는 별도의 회원가입 절차 없이 모든 블로그 글과 계산기 도구를 자유롭게 이용할 수 있습니다. 다만, 문의하기 폼 접수 및 서비스 안정화 과정에서 다음 정보가 처리될 수 있습니다:
          </p>
          <ul className="list-disc list-inside text-slate-600 dark:text-slate-400 pl-2 space-y-1 text-xs sm:text-sm">
            <li>자동 수집 항목: 접속 IP 주소, 쿠키(Cookie), 방문 일시, 브라우저 종류 및 OS 정보</li>
            <li>문의하기 접수 시: 이름(또는 닉네임), 회신용 이메일 주소, 문의 내용</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 border-l-3 border-blue-600 pl-2.5">
            2. 구글 애드센스(Google AdSense) 및 쿠키(Cookie) 운용 고지
          </h2>
          <p>
            본 사이트는 서비스 운영 및 유지를 위해 구글(Google LLC)을 포함한 제3자 광고 사업자의 광고를 게재할 수 있습니다:
          </p>
          <ul className="list-disc list-inside text-slate-600 dark:text-slate-400 pl-2 space-y-2 text-xs sm:text-sm">
            <li>
              구글을 비롯한 서드파티 공급업체는 이용자가 본 웹사이트나 다른 웹사이트를 과거에 방문한 기록을 바탕으로 광고를 게재하기 위해 쿠키를 사용합니다.
            </li>
            <li>
              구글의 광고 쿠키 사용으로 인해 구글 및 파트너사는 이용자의 방문 정보를 바탕으로 관련성 높은 맞춤형 광고를 제공할 수 있습니다.
            </li>
            <li>
              이용자는{" "}
              <a
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 dark:text-blue-400 font-semibold underline"
              >
                구글 광고 설정 페이지
              </a>
              를 방문하여 개인 맞춤 광고 게재를 비활성화(Opt-out)할 수 있습니다.
            </li>
            <li>
              또한,{" "}
              <a
                href="https://www.aboutads.info"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 dark:text-blue-400 font-semibold underline"
              >
                aboutads.info
              </a>
              에서 제3자 공급업체의 맞춤 광고용 쿠키 수집을 차단할 수 있습니다.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 border-l-3 border-blue-600 pl-2.5">
            3. 웹 브라우저의 쿠키 설정 거부 방법
          </h2>
          <p>
            이용자는 웹 브라우저 옵션을 설정함으로써 모든 쿠키를 허용하거나, 쿠키가 저장될 때마다 확인을 거치거나, 모든 쿠키의 저장을 거부할 수 있습니다:
          </p>
          <ul className="list-disc list-inside text-slate-600 dark:text-slate-400 pl-2 space-y-1 text-xs sm:text-sm">
            <li><strong>Chrome:</strong> 설정 &gt; 개인정보 보호 및 보안 &gt; 쿠키 및 기타 사이트 데이터</li>
            <li><strong>Safari:</strong> 환경설정 &gt; 개인정보 보호 &gt; 크로스 사이트 추적 방지</li>
            <li><strong>Edge:</strong> 설정 &gt; 쿠키 및 사이트 권한 &gt; 쿠키 및 사이트 데이터 관리</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 border-l-3 border-blue-600 pl-2.5">
            4. 개인정보의 보유 및 파기
          </h2>
          <p>
            문의 회신 등 수집 및 이용 목적이 달성된 정보는 지체 없이 파기하며, 전자적 파일 형태는 복구 불가능한 기술적 방법으로 삭제합니다.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 border-l-3 border-blue-600 pl-2.5">
            5. 개인정보 보호책임자 및 문의처
          </h2>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-4 text-xs sm:text-sm space-y-1 text-slate-600 dark:text-slate-300">
            <p>• <strong>담당 부서:</strong> BriefPost 편집팀</p>
            <p>• <strong>개인정보 보호책임자:</strong> BriefPost 편집팀 (운영 책임자)</p>
            <p>• <strong>이메일 문의:</strong> contact.briefpost@gmail.com</p>
          </div>
        </section>
      </div>

      <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
        <Link href="/" className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline">
          ← BriefPost 홈으로 돌아가기
        </Link>
      </div>
    </article>
  );
}
