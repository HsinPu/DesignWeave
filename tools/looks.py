"""Presentation order, visible style names and representative colors for both galleries."""
# Group, style, three swatches. These labels do not change task ranking.
LOOKS = {
    "mist-lodge": ("影像主視覺", "山林攝影", ("183c31", "e0ad69", "faf8ee")),
    "sunzip": ("影像主視覺", "普普撞色", ("fcec9e", "ff8918", "103499")),
    "night-wave": ("影像主視覺", "霓虹光影", ("09091a", "6766e7", "d3b4ff")),
    "exhibition": ("插畫與海報", "幾何海報", ("153749", "e77245", "f6f2e6")),
    "folio": ("插畫與海報", "復古版畫", ("17463b", "bc4536", "f5efdb")),
    "studio": ("插畫與海報", "植物插畫", ("183e2d", "f88136", "faf8ed")),
    "market-cart": ("插畫與海報", "暖色器物", ("8b3d24", "c59d7f", "f9f6ef")),
    "file-desk": ("工作介面", "深色多欄", ("142338", "5184b5", "a5cdf2")),
    "assistant": ("工作介面", "柔和留白", ("51388e", "dcd3f4", "f9f8fd")),
    "filters": ("工作介面", "密集表格", ("172b42", "006452", "f5f6f3")),
    "team-setup": ("工作介面", "分步導覽", ("173650", "86d4c6", "e6f5f2")),
}


def ordered(rows):
    order = {key: i for i, key in enumerate(LOOKS)}
    return sorted(rows, key=lambda row: order[row["id"]])


def swatches(key):
    circles = ''.join(f'<circle cx="{7+20*i}" cy="8" r="6.5" fill="#{color}"/>'
                      for i, color in enumerate(LOOKS[key][2]))
    return (f'<svg aria-hidden="true" class="swatches" width="54" height="16" '
            f'viewBox="0 0 54 16" stroke="#14223826">{circles}</svg>')
