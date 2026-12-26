import assert from "node:assert/strict";
import test from "node:test";
import { Container } from "@pixi/display";
import { MixBlend, MixDirection } from "@pixi-spine/base";
import {
  AttachmentTimeline, BoneData, ClippingAttachment, MeshAttachment, RegionAttachment,
  Skeleton, SkeletonData, Skin, SlotData,
} from "@pixi-spine/runtime-3.7";
import { applySpinePartVisibility, createSpinePartLayer, setSpinePartsHidden } from "./spineParts.ts";

function fixture() {
  const data = new SkeletonData();
  const root = new BoneData(0, "root", null);
  data.bones.push(root);
  const base = data.defaultSkin = new Skin("default");
  const summer = new Skin("summer");
  data.skins.push(base, summer);
  const slots = ["mask", "left", "right", "empty"].map((name, i) => new SlotData(i, name, root));
  slots[1].attachmentName = slots[2].attachmentName = "open";
  data.slots.push(...slots);
  // Different lookup keys and slots can share both the atlas region and display name.
  const region = {};
  const image = () => Object.assign(new RegionAttachment("eye"), { region });
  base.addAttachment(0, "clip", new ClippingAttachment("eye"));
  base.addAttachment(1, "open", image());
  base.addAttachment(1, "closed", image());
  base.addAttachment(2, "open", image());
  base.addAttachment(3, "missing", new RegionAttachment("no-region"));
  summer.addAttachment(1, "open", Object.assign(new MeshAttachment("eye"), { region }));
  summer.addAttachment(1, "wink", image());

  const skeleton = new Skeleton(data);
  const draws = [];
  const slotContainers = slots.map(({ name }) => {
    const container = new Container();
    container._render = renderer => draws.push([name, renderer]);
    return container;
  });
  return { spine: { skeleton, slotContainers }, base, summer, draws };
}

test("스킨의 키로 파츠를 찾고 기본 스킨에서 누락된 항목을 보충한다", () => {
  const { spine, base, summer } = fixture();
  const original = createSpinePartLayer(spine, "actor");
  spine.skeleton.setSkin(summer);
  const layer = createSpinePartLayer(spine, "actor");
  assert.notEqual(original.id, layer.id);
  assert.deepEqual(layer.parts.map(part => part.name), ["left", "right"]);
  const [left, right] = layer.parts;
  assert.equal(left.container, spine.slotContainers[1]);
  const byKey = new Map(left.images.map(image => [image.name, image]));
  assert.equal(left.images.length, 3);
  assert.equal(byKey.get("open").attachment, summer.getAttachment(1, "open"));
  assert.equal(byKey.get("closed").attachment, base.getAttachment(1, "closed"));
  assert.equal(byKey.get("wink").attachment, summer.getAttachment(1, "wink"));
  assert.notEqual(byKey.get("open").id, right.images[0].id);
});

test("슬롯 전체를 숨긴 뒤 일부만 복원하면 애니메이션에서 그 파츠만 다시 보인다", () => {
  const { spine, draws } = fixture();
  const layer = createSpinePartLayer(spine, "actor");
  const [left, right] = layer.parts;
  const initial = new Set();
  const all = setSpinePartsHidden(initial, left.images, true);
  const partial = setSpinePartsHidden(all, left.images.filter(image => image.name === "closed"), false);
  assert.deepEqual([initial.size, all.size, partial.size], [0, 2, 1]);
  const restoreAll = applySpinePartVisibility([layer], all);
  left.container.render(1);
  right.container.render(2);
  restoreAll();

  const restore = applySpinePartVisibility([layer], partial);
  const timeline = new AttachmentTimeline(3);
  timeline.slotIndex = 1;
  ["open", "closed", "open"].forEach((key, i) => timeline.setFrame(i, i, key));
  for (let i = 0; i < 3; i++) {
    timeline.apply(spine.skeleton, i - 1, i, [], 1, MixBlend.replace, MixDirection.mixIn);
    const active = left.slot.getAttachment();
    left.container.render(i);
    assert.equal(left.slot.getAttachment(), active);
  }
  restore();
  left.container.render(3);
  assert.deepEqual(draws, [["right", 2], ["left", 1], ["left", 3]]);
  assert.equal(setSpinePartsHidden(partial, left.images, false).size, 0);
});

test("같은 모델을 다시 열면 선택을 유지하고 다른 모델이나 배경에는 적용하지 않는다", () => {
  const first = createSpinePartLayer(fixture().spine, "actor");
  const hidden = setSpinePartsHidden(new Set(), first.parts[0].images, true);
  const layers = [["actor"], ["other"], ["actor", "배경"]].map(args => {
    const { spine, draws } = fixture();
    return { layer: createSpinePartLayer(spine, ...args), draws };
  });
  const restore = applySpinePartVisibility(layers.map(({ layer }) => layer), hidden);
  for (const { layer } of layers) layer.parts[0].container.render(1);
  assert.deepEqual(layers.map(({ draws }) => draws.length), [0, 1, 1]);
  restore();
});

test("이미지와 마스크가 한 슬롯을 공유해도 마스크가 활성화된 프레임은 그린다", () => {
  const { spine, base, draws } = fixture();
  const mask = new ClippingAttachment("mask");
  base.addAttachment(1, "mask", mask);
  const layer = createSpinePartLayer(spine, "mixed");
  const [part] = layer.parts;
  assert.deepEqual(part.images.map(image => image.name), ["open", "closed"]);
  const restore = applySpinePartVisibility([layer], new Set(part.images.map(image => image.id)));
  part.container.render(1);
  part.slot.setAttachment(mask);
  part.container.render(2);
  part.slot.setAttachment(part.images[1].attachment);
  part.container.render(3);
  restore();
  part.container.render(4);
  assert.deepEqual(draws, [["left", 2], ["left", 4]]);
});

test("정리 시 상속한 렌더와 자체 속성을 복원하고 이후에 교체된 렌더는 보존한다", () => {
  const { spine } = fixture();
  const layer = createSpinePartLayer(spine, "actor");
  const [left, right] = layer.parts.map(part => part.container);
  const hidden = setSpinePartsHidden(new Set(), layer.parts.flatMap(part => part.images), true);
  Object.defineProperty(right, "render", { configurable: true, writable: true, value() {} });
  const own = Object.getOwnPropertyDescriptor(right, "render");
  assert.equal(applySpinePartVisibility([layer], new Set()), undefined);
  const restore = applySpinePartVisibility([layer], hidden);
  assert.notEqual(right.render, own.value);
  restore();
  assert.equal(Object.hasOwn(left, "render"), false);
  assert.deepEqual(Object.getOwnPropertyDescriptor(right, "render"), own);
  const cleanup = applySpinePartVisibility([layer], hidden);
  const replacement = () => {};
  right.render = replacement;
  cleanup();
  assert.equal(right.render, replacement);
});
