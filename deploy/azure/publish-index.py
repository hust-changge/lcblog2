"""Render RSS and sitemap from the same public API used by the blog."""
import json
import os
import tempfile
from datetime import datetime
from email.utils import format_datetime
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen
from xml.etree import ElementTree as xml
from zoneinfo import ZoneInfo

SITE = 'https://lcaiywh.xyz'
API = 'http://127.0.0.1:18080/post/list?pageSize=12&orderBy=create_time&orderType=desc'
OUTPUT = Path(os.environ.get('STATE_DIRECTORY', '.'))


def public_posts():
    posts = {}
    page = 1
    while True:
        with urlopen(f'{API}&page={page}', timeout=10) as response:
            result = json.load(response)
        if result['code'] != 200:
            raise ValueError('Public post list unavailable')
        data = result['data']
        before = len(posts)
        posts.update((row['id'], row) for row in data['rows'])
        if len(posts) >= data['total']:
            break
        if len(posts) == before:
            raise ValueError('Incomplete post list')
        page += 1
    return sorted((p for p in posts.values() if not p.get('editing')),
                  key=lambda p: p['createTime'], reverse=True)


def publish(filename, root):
    xml.indent(root)
    payload = xml.tostring(root, encoding='utf-8', xml_declaration=True)
    xml.fromstring(payload)
    dest = OUTPUT / filename
    if dest.exists() and dest.read_bytes() == payload:
        return
    with tempfile.NamedTemporaryFile(dir=OUTPUT, delete=False) as tmp:
        tmp.write(payload)
    os.chmod(tmp.name, 0o644)
    os.replace(tmp.name, dest)


def generate(posts):
    rss = xml.Element('rss', version='2.0')
    channel = xml.SubElement(rss, 'channel')
    xml.SubElement(channel, 'title').text = 'BigChang · 刘畅的技术博客'
    xml.SubElement(channel, 'link').text = SITE + '/'
    xml.SubElement(channel, 'description').text = 'Java 后端、AI Agent 开发与个人项目实践'
    xml.SubElement(channel, 'language').text = 'zh-CN'
    sitemap = xml.Element('urlset', xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
    for path in ('/', '/archive', '/topics', '/projects', '/about', '/links', '/talks', '/albums', '/logs'):
        xml.SubElement(xml.SubElement(sitemap, 'url'), 'loc').text = SITE + path
    for i, post in enumerate(posts):
        link = SITE + '/posts/' + quote(str(post['id']), safe='')
        url = xml.SubElement(sitemap, 'url')
        xml.SubElement(url, 'loc').text = link
        xml.SubElement(url, 'lastmod').text = (post.get('updateTime') or post['createTime'])[:10]
        if i >= 30:
            continue
        item = xml.SubElement(channel, 'item')
        for tag in ('title', 'description'):
            xml.SubElement(item, tag).text = post.get(tag) or ''
        xml.SubElement(item, 'link').text = link
        xml.SubElement(item, 'guid').text = link
        created = datetime.fromisoformat(post['createTime'])
        if created.tzinfo is None:
            created = created.replace(tzinfo=ZoneInfo('Asia/Shanghai'))
        xml.SubElement(item, 'pubDate').text = format_datetime(created)
    publish('rss.xml', rss)
    publish('sitemap.xml', sitemap)


if __name__ == '__main__':
    generate(public_posts())
