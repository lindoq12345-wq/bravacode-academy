"""Verifica o caminho público usado pelo navegador, sem gravar dados de alunos."""
import json
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

SITE = "https://bravacode-academy.vercel.app"
PROJECT = "https://hqxdelxwcpqavvreyxst.supabase.co"


def read_json(url, headers=None):
    request = Request(url, headers={"Cache-Control": "no-cache", **(headers or {})})
    with urlopen(request, timeout=10) as response:
        return json.load(response)


def check_production():
    config = read_json(f"{SITE}/api/supabase-config")
    if config.get("url", "").rstrip("/") != PROJECT:
        raise ValueError("A Vercel aponta para outro projeto ou está sem SUPABASE_URL.")
    key = config.get("publishableKey", "")
    if not key.startswith("sb_publishable_"):
        raise ValueError("A chave pública do projeto está ausente ou inválida.")
    result = read_json(f"{PROJECT}/rest/v1/courses?select=id,slug&limit=0", {"apikey": key})
    if result != []:
        raise ValueError("Resposta inesperada ao consultar o catálogo com limite zero.")


if __name__ == "__main__":
    for attempt in range(3):
        try:
            check_production()
            print("Configuração da Vercel e consulta pública ao catálogo validadas.")
            break
        except (HTTPError, URLError, TimeoutError) as error:
            if attempt == 2:
                raise
            print(f"A consulta falhou ({type(error).__name__}). Repetindo em 3 s.")
            time.sleep(3)
