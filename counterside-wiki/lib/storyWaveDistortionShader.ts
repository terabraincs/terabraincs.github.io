// Original NKC/NKC_DISTORTION equations. Shared by the product and native GPU oracle.
export const STORY_WAVE_DISTORTION_VERTEX_SHADER = `
attribute vec2 a_position;
attribute vec2 a_uv;
uniform mat3 u_matrix;
uniform sampler2D u_noise;
uniform sampler2D u_base;
uniform sampler2D u_mask;
uniform vec2 u_noise_scale;
uniform vec2 u_base_scale;
uniform vec2 u_base_offset;
uniform float u_shader_time;
uniform float u_speed;
uniform float u_distortion;
uniform float u_amount_factor;
varying highp vec2 v_displaced_screen_uv;
void main() {
  vec3 pixel = u_matrix * vec3(a_position, 1.0);
  gl_Position = vec4(pixel.x / 960.0, pixel.y / 540.0, 0.0, 1.0);
  float noise = texture2D(u_noise, a_uv * u_noise_scale).r;
  float base = texture2D(u_base, a_uv * u_base_scale + u_base_offset).r;
  float mask = texture2D(u_mask, a_uv).r;
  float angle = u_shader_time * noise * u_speed;
  vec2 direction = vec2(cos(angle), -sin(angle));
  vec2 screen_uv = vec2(pixel.x / 1920.0 + 0.5, pixel.y / 1080.0 + 0.5);
  v_displaced_screen_uv = screen_uv + direction * base * mask * u_distortion * u_amount_factor;
}`;

export const STORY_WAVE_DISTORTION_FRAGMENT_SHADER = `
precision highp float;
varying highp vec2 v_displaced_screen_uv;
uniform sampler2D u_screen;
void main() {
  gl_FragColor = texture2D(u_screen, clamp(v_displaced_screen_uv, vec2(0.0), vec2(1.0)));
}`;
