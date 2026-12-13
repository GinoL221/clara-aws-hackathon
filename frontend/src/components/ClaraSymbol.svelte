<script lang="ts">
  interface Props {
    className?: string;
  }

  let { className = "brand-logo" }: Props = $props();
</script>

<svg class={className} viewBox="0 0 256 256" aria-hidden="true" focusable="false">
  <path
    fill="var(--logo-cutout)"
    d="M66 52H190A22 22 0 0 1 212 74V142A22 22 0 0 1 190 164H66A22 22 0 0 1 44 142V74A22 22 0 0 1 66 52Z"
  />
  <path
    fill="var(--logo-ink)"
    fill-rule="evenodd"
    d="M64 32H192A40 40 0 0 1 232 72V144A40 40 0 0 1 192 184H64A40 40 0 0 1 24 144V72A40 40 0 0 1 64 32ZM66 52H190A22 22 0 0 1 212 74V142A22 22 0 0 1 190 164H66A22 22 0 0 1 44 142V74A22 22 0 0 1 66 52Z"
  />
  <path fill="var(--logo-ink)" d="M58 176V232L114 176Z" />
  <path
    fill="var(--logo-ink)"
    d="M79 70H177A7 7 0 0 1 184 77V77A7 7 0 0 1 177 84H79A7 7 0 0 1 72 77V77A7 7 0 0 1 79 70ZM79 130H143A7 7 0 0 1 150 137V137A7 7 0 0 1 143 144H79A7 7 0 0 1 72 137V137A7 7 0 0 1 79 130Z"
  />
  <path fill="var(--logo-highlight)" d="M60 94H199L192 120H53Z" />
</svg>
